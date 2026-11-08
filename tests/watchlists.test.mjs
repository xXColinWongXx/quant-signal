import { findStock } from "./fixtures/demo-catalog.ts";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import * as schema from "../src/db/schema.ts";
import { authOptions } from "../src/lib/auth/options.ts";
import { watchlistRepository } from "../src/lib/watchlists/repository.ts";
import { watchlistCommands } from "../src/lib/watchlists/commands.ts";

const form = (values) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

test("watchlist persistence and authenticated commands against isolated PostgreSQL", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  for (const file of ["0000_initial_schema.sql", "0001_better_auth.sql", "0002_amused_purple_man.sql", "0003_auth_rate_limit_storage.sql"]) {
    await pg.exec(await readFile(new URL(`../drizzle/${file}`, import.meta.url), "utf8"));
  }
  const db = drizzle(pg, { schema });
  const repository = watchlistRepository(db);
  const owner = randomUUID();
  const stranger = randomUUID();
  await db.insert(schema.users).values([
    { id: owner, name: "Owner", email: "owner@example.test" },
    { id: stranger, name: "Stranger", email: "stranger@example.test" },
  ]);
  let userId = owner;
  const commands = watchlistCommands(async () => userId, () => repository, async (symbol) => findStock(symbol));
  const mutate = (command, values) => commands.mutate(command, form(values));
  let id;
  let second;

  await t.test("anonymous reads and every mutation reject before accessing persistence", async () => {
    const anonymous = watchlistCommands(async () => null, () => { throw new Error("must not access repository"); });
    assert.equal((await anonymous.list()).unauthenticated, true);
    for (const command of ["create", "rename", "delete", "add", "remove"]) {
      assert.equal((await anonymous.mutate(command, form({ name: "List", id: randomUUID(), symbol: "AAPL" }))).unauthenticated, true);
    }
  });
  await t.test("invalid inputs fail without database writes", async () => {
    for (const name of ["", "   ", "x".repeat(81)]) assert.equal((await mutate("create", { name })).ok, false);
    for (const command of ["rename", "delete", "add", "remove"]) assert.equal((await mutate(command, { id: "bad-id", name: "Name", symbol: "AAPL" })).ok, false);
    assert.deepEqual(await repository.list(owner), []);
  });
  await t.test("create trims names, ignores forged ownership and retains empty lists", async () => {
    const result = await mutate("create", { name: "  Technology  ", userId: stranger });
    assert.equal(result.ok, true);
    id = result.id;
    second = (await mutate("create", { name: "Long term" })).id;
    const lists = await repository.list(owner);
    assert.equal(lists.length, 2);
    assert.deepEqual(lists[0], { id, name: "Technology", items: [] });
    assert.deepEqual(await repository.list(stranger), []);
  });
  await t.test("unknown symbols and malformed names do not create records", async () => {
    assert.equal((await mutate("add", { id, symbol: "NOT-IN-CATALOG" })).ok, false);
    assert.equal((await mutate("rename", { id, name: "   " })).ok, false);
    assert.equal((await mutate("add", { id: randomUUID(), symbol: "AAPL" })).ok, false);
    assert.equal((await pg.query("SELECT * FROM stocks")).rows.length, 0);
  });
  await t.test("concurrent duplicate adds are idempotent and symbols are canonical", async () => {
    const results = await Promise.all([mutate("add", { id, symbol: " aapl " }), mutate("add", { id, symbol: "AAPL" })]);
    assert.ok(results.every((result) => result.ok));
    assert.ok(results.some((result) => result.message.includes("already")));
    assert.deepEqual((await repository.list(owner))[0].items, [{ symbol: "AAPL", name: "Apple Inc." }]);
    assert.equal((await pg.query("SELECT * FROM stocks")).rows.length, 1);
    assert.equal((await pg.query("SELECT * FROM watchlist_items")).rows.length, 1);
  });
  await t.test("same stock may belong to multiple lists and catalog dots work", async () => {
    assert.equal((await mutate("add", { id: second, symbol: "AAPL" })).ok, true);
    assert.equal((await mutate("add", { id: second, symbol: "brk.b" })).ok, true);
    assert.equal((await repository.list(owner))[1].items.length, 2);
  });
  await t.test("another user cannot list, rename, delete, add, or remove owner data", async () => {
    userId = stranger;
    assert.deepEqual((await commands.list()).lists, []);
    for (const [command, values] of [
      ["rename", { id, name: "Stolen" }], ["delete", { id }],
      ["add", { id, symbol: "MSFT" }], ["remove", { id, symbol: "AAPL" }],
    ]) assert.equal((await mutate(command, { ...values, userId: owner })).ok, false);
    assert.equal((await repository.list(owner))[0].name, "Technology");
    assert.equal((await repository.list(owner))[0].items.length, 1);
    assert.equal((await pg.query("SELECT * FROM stocks WHERE symbol = 'MSFT'")).rows.length, 0);
    userId = owner;
  });
  await t.test("owner can rename and remove without affecting another list", async () => {
    assert.equal((await mutate("rename", { id, name: "  Core holdings  " })).ok, true);
    assert.equal((await repository.list(owner))[0].name, "Core holdings");
    assert.equal((await mutate("remove", { id, symbol: "aapl" })).ok, true);
    assert.equal((await mutate("remove", { id, symbol: "AAPL" })).ok, false);
    assert.equal((await repository.list(owner))[0].items.length, 0);
    assert.equal((await repository.list(owner))[1].items.length, 2);
  });
  await t.test("deleting a list cascades membership but preserves stock identities", async () => {
    assert.equal((await mutate("delete", { id: second })).ok, true);
    assert.equal((await mutate("delete", { id: second })).ok, false);
    assert.equal((await pg.query("SELECT * FROM watchlist_items")).rows.length, 0);
    assert.equal((await pg.query("SELECT * FROM stocks")).rows.length, 2);
    assert.equal((await repository.list(owner)).length, 1);
  });
  await t.test("real Better Auth sessions authorize commands; revocation removes access", async () => {
    const auth = betterAuth({
      ...authOptions, baseURL: "http://localhost:3000", secret: randomBytes(32).toString("base64"),
      database: drizzleAdapter(db, { provider: "pg", transaction: true,
        schema: { user: schema.users, session: schema.sessions, account: schema.accounts, verification: schema.verifications, rateLimit: schema.rateLimits } }),
    });
    const signup = await auth.handler(new Request("http://localhost:3000/api/auth/sign-up/email", {
      method: "POST", headers: { "content-type": "application/json", origin: "http://localhost:3000", "x-vercel-forwarded-for": "198.51.100.23" },
      body: JSON.stringify({ email: "session@example.test", name: "Session user", password: "Test-only-long-password-123" }),
    }));
    assert.equal(signup.status, 200);
    const cookie = signup.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
    const sessionCommands = watchlistCommands(async () => (await auth.api.getSession({ headers: new Headers({ cookie }) }))?.user.id ?? null, () => repository, async (symbol) => findStock(symbol));
    assert.equal((await sessionCommands.mutate("create", form({ name: "Session list" }))).ok, true);
    assert.equal((await sessionCommands.list()).lists.length, 1);
    assert.equal((await sessionCommands.mutate("delete", form({ id }))).ok, false);
    await pg.exec("UPDATE sessions SET expires_at = now() - interval '1 day'");
    assert.equal((await sessionCommands.list()).unauthenticated, true);
    assert.equal((await sessionCommands.mutate("create", form({ name: "Expired" }))).unauthenticated, true);
  });
});

test("database and session failures return safe errors without credential details", async () => {
  const secret = "postgres://secret-credentials";
  const brokenSession = watchlistCommands(async () => { throw new Error(secret); }, () => { throw new Error(secret); });
  const brokenDb = watchlistCommands(async () => randomUUID(), () => { throw new Error(secret); });
  for (const commands of [brokenSession, brokenDb]) {
    const read = await commands.list();
    const write = await commands.mutate("create", form({ name: "Test" }));
    assert.equal(read.ok, false);
    assert.equal(write.ok, false);
    assert.ok(!JSON.stringify([read, write]).includes(secret));
  }
});

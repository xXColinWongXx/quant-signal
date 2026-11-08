import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import * as schema from "../src/db/schema.ts";
import { authOptions } from "../src/lib/auth/options.ts";
import { applicationBoundaries } from "./helpers/application-boundaries.mjs";
globalThis.qaAuth = {};
applicationBoundaries({
  "server-only": "export {}",
  "next/headers": "export async function headers(){return globalThis.qaAuth.headers}",
  "next/cache": "export function revalidatePath(path){globalThis.qaAuth.paths.push(path)}",
  "next/navigation": "export function redirect(path){throw new Error('REDIRECT:'+path)}",
  "lib/auth/server": "export function getAuth(){return globalThis.qaAuth.auth}",
  "db": "export function getDb(){globalThis.qaAuth.dbCalls++;return globalThis.qaAuth.db}",
  "lib/market-data/server": "export function getMarketRepository(){return {reference:async symbol=>({symbol,name:'Apple'})}}",
});
const { requireSession } = await import("../src/lib/auth/session.ts");
const { loadWatchlists, mutateWatchlist } = await import("../src/app/watchlist/actions.ts");
const form = (values) => {
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) result.set(key, value);
  return result;
};
test("application wrappers enforce real sessions, ownership, and success-only revalidation", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  for (const file of ["0000_initial_schema.sql", "0001_better_auth.sql", "0002_amused_purple_man.sql", "0003_auth_rate_limit_storage.sql"]) {
    await pg.exec(await readFile(new URL("../drizzle/" + file, import.meta.url), "utf8"));
  }
  const db = drizzle(pg, { schema });
  const auth = betterAuth({ ...authOptions, baseURL: "http://localhost:3000",
    secret: randomBytes(32).toString("base64"),
    database: drizzleAdapter(db, { provider: "pg", transaction: true,
      schema: { user: schema.users, session: schema.sessions, account: schema.accounts, verification: schema.verifications, rateLimit: schema.rateLimits } }),
  });
  Object.assign(globalThis.qaAuth, { auth, db, headers: new Headers(), paths: [], dbCalls: 0 });
  await assert.rejects(requireSession(), /REDIRECT:\/sign-in/);
  assert.equal((await loadWatchlists()).unauthenticated, true);
  for (const command of ["create", "rename", "delete", "add", "remove"]) {
    assert.equal((await mutateWatchlist(command, form({}))).unauthenticated, true);
  }
  assert.equal(globalThis.qaAuth.dbCalls, 0);
  async function signup(email) {
    const response = await auth.handler(new Request("http://localhost:3000/api/auth/sign-up/email", {
      method: "POST", headers: { origin: "http://localhost:3000", "content-type": "application/json", "x-vercel-forwarded-for": email === "owner@qa.test" ? "198.51.100.21" : "198.51.100.22" },
      body: JSON.stringify({ email, name: "QA user", password: "QA-only-password-12345" }),
    }));
    assert.equal(response.status, 200);
    return new Headers({ cookie: response.headers.getSetCookie().map(v => v.split(";")[0]).join("; ") });
  }
  const owner = await signup("owner@qa.test");
  globalThis.qaAuth.headers = owner;
  const session = await requireSession();
  const created = await mutateWatchlist("create", form({ name: "QA", userId: "forged" }));
  assert.equal(created.ok, true);
  const id = created.id;
  assert.equal((await loadWatchlists()).lists.length, 1);
  assert.equal((await mutateWatchlist("add", form({ id, symbol: "AAPL" }))).ok, true);
  globalThis.qaAuth.headers = await signup("stranger@qa.test");
  const count = globalThis.qaAuth.paths.length;
  assert.deepEqual((await loadWatchlists()).lists, []);
  for (const command of ["rename", "delete", "add", "remove"]) {
    assert.equal((await mutateWatchlist(command, form({ id, name: "Stolen", symbol: "AAPL", userId: session.user.id }))).ok, false);
  }
  assert.equal(globalThis.qaAuth.paths.length, count);
  globalThis.qaAuth.headers = owner;
  for (const [command, fields] of [["rename", { name: "Renamed" }], ["remove", { symbol: "AAPL" }], ["delete", {}]]) {
    assert.equal((await mutateWatchlist(command, form({ id, ...fields }))).ok, true);
  }
  assert.deepEqual(globalThis.qaAuth.paths, Array(5).fill("/watchlist"));
  await pg.exec("UPDATE sessions SET expires_at = now() - interval '1 day'");
  await assert.rejects(requireSession(), /REDIRECT:\/sign-in/);
  assert.equal((await mutateWatchlist("create", form({ name: "Expired" }))).unauthenticated, true);
  const pathsBeforeFailure = globalThis.qaAuth.paths.length;
  globalThis.qaAuth.auth = { api: { getSession: async () => { throw Error("private-db-detail"); } } };
  assert.equal((await loadWatchlists()).ok, false);
  const failed = await mutateWatchlist("create", form({ name: "Failure" }));
  assert.equal(failed.ok, false);
  assert.ok(!JSON.stringify(failed).includes("private-db-detail"));
  assert.equal(globalThis.qaAuth.paths.length, pathsBeforeFailure);
});

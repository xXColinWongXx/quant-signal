import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import * as schema from "../src/db/schema.ts";
import { authOptions } from "../src/lib/auth/options.ts";
import { getAuthEnvironment } from "../src/lib/auth/env.ts";

test("auth configuration rejects missing secrets and untrusted URL shapes without leaking values", () => {
  assert.throws(() => getAuthEnvironment({}), /BETTER_AUTH_SECRET/);
  const secret = randomBytes(32).toString("base64");
  for (const value of ["http://example.com", "https://user:password@example.com", "https://example.com/path", "https://example.com?secret=hidden"]) {
    assert.throws(() => getAuthEnvironment({ BETTER_AUTH_SECRET: secret, BETTER_AUTH_URL: value }), (error) => error.message.includes("BETTER_AUTH_URL") && !error.message.includes(value) && !error.message.includes(secret));
  }
  assert.equal(getAuthEnvironment({ BETTER_AUTH_SECRET: secret, BETTER_AUTH_URL: "http://localhost:3000/" }).baseURL, "http://localhost:3000");
});

test("auth migrations and credential lifecycle against isolated PostgreSQL", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec(await readFile(new URL("../drizzle/0000_initial_schema.sql", import.meta.url), "utf8"));
  const legacy = await pg.query("INSERT INTO users (email) VALUES ('legacy@example.test') RETURNING id");
  const legacyId = legacy.rows[0].id;
  await pg.query("INSERT INTO watchlists (user_id, name) VALUES ($1, 'Existing list')", [legacyId]);
  await pg.exec(await readFile(new URL("../drizzle/0001_better_auth.sql", import.meta.url), "utf8"));
  await pg.exec(await readFile(new URL("../drizzle/0003_auth_rate_limit_storage.sql", import.meta.url), "utf8"));
  const existing = await pg.query("SELECT name, email_verified FROM users WHERE id = $1", [legacyId]);
  assert.equal(existing.rows[0].name, "QuantSignal user");
  assert.equal(existing.rows[0].email_verified, false);
  assert.equal((await pg.query("SELECT * FROM watchlists WHERE user_id = $1", [legacyId])).rows.length, 1);

  const auth = betterAuth({
    ...authOptions,
    baseURL: "http://localhost:3000",
    secret: randomBytes(32).toString("base64"),
    trustedOrigins: ["http://localhost:3000"],
    database: drizzleAdapter(drizzle(pg, { schema }), {
      provider: "pg", transaction: true,
      schema: { user: schema.users, session: schema.sessions, account: schema.accounts, verification: schema.verifications, rateLimit: schema.rateLimits },
    }),
  });
  const password = "Test-only-long-password-123";
  const email = "auth@example.test";
  const request = (path, body, cookie, origin = "http://localhost:3000", authInstance = auth, ip = "198.51.100.10") => authInstance.handler(new Request(`http://localhost:3000/api/auth/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", origin, "x-vercel-forwarded-for": ip, ...(cookie ? { cookie } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
  const sessionCookie = (response) => response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");

  await t.test("anonymous sessions contain no user", async () => {
    assert.equal(await (await request("get-session")).json(), null);
  });
  await t.test("weak passwords are rejected by the server", async () => {
    assert.equal((await request("sign-up/email", { email, password: "short", name: "Test" })).status, 400);
  });
  let cookie;
  await t.test("signup stores a password hash, a UUID user, and an HttpOnly session", async () => {
    const response = await request("sign-up/email", { email, password, name: "Test User" });
    assert.equal(response.status, 200, await response.clone().text());
    assert.match(response.headers.get("set-cookie"), /HttpOnly/i);
    cookie = sessionCookie(response);
    const session = await (await request("get-session", undefined, cookie)).json();
    assert.equal(session.user.email, email);
    assert.match(session.user.id, /^[a-f0-9-]{36}$/i);
    const rows = await pg.query("SELECT password FROM accounts WHERE user_id = $1", [session.user.id]);
    assert.ok(rows.rows[0].password);
    assert.notEqual(rows.rows[0].password, password);
  });
  await t.test("signout revokes the stored session", async () => {
    assert.equal((await request("sign-out", {}, cookie)).status, 200);
    assert.equal(await (await request("get-session", undefined, cookie)).json(), null);
  });
  await t.test("wrong passwords fail and correct credentials create a new session", async () => {
    assert.equal((await request("sign-in/email", { email, password: "incorrect-password" })).status, 401);
    const response = await request("sign-in/email", { email, password });
    assert.equal(response.status, 200, await response.clone().text());
    cookie = sessionCookie(response);
    assert.equal((await (await request("get-session", undefined, cookie)).json()).user.name, "Test User");
  });
  await t.test("duplicate signup cannot create another user", async () => {
    const response = await request("sign-up/email", { email, password, name: "Duplicate" });
    assert.notEqual(response.status, 429);
    assert.equal((await pg.query("SELECT * FROM users WHERE email = $1", [email])).rows.length, 1);
  });
  await t.test("cross-origin mutations and expired sessions are rejected", async () => {
    assert.equal((await request("sign-out", {}, cookie, "https://untrusted.example")).status, 403);
    await pg.exec("UPDATE sessions SET expires_at = now() - interval '1 day'");
    assert.equal(await (await request("get-session", undefined, cookie)).json(), null);
  });
  await t.test("rate limits share counters across auth instances", async () => {
    const adapter = () => drizzleAdapter(drizzle(pg, { schema }), {
      provider: "pg", transaction: true,
      schema: { user: schema.users, session: schema.sessions, account: schema.accounts, verification: schema.verifications, rateLimit: schema.rateLimits },
    });
    const first = betterAuth({ ...authOptions, baseURL: "http://localhost:3000", secret: randomBytes(32).toString("base64"), database: adapter() });
    const second = betterAuth({ ...authOptions, baseURL: "http://localhost:3000", secret: randomBytes(32).toString("base64"), database: adapter() });
    for (let i = 0; i < 3; i++) {
      const response = await request("sign-up/email", { email: `limited-${i}@example.test`, password: "short", name: "Test" }, undefined, "http://localhost:3000", first, "198.51.100.20");
      assert.equal(response.status, 400);
    }
    const limited = await request("sign-up/email", { email: "limited-4@example.test", password: "short", name: "Test" }, undefined, "http://localhost:3000", second, "198.51.100.20");
    assert.equal(limited.status, 429);
  });
});

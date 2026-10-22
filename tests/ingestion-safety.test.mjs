import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../src/db/schema.ts";
import { marketRepository } from "../src/lib/market-data/repository.ts";
import { ingestSymbol } from "../src/lib/market-data/ingest.ts";
const reference = { symbol: "AAPL", name: "Apple", providerSymbol: "AAPL", currency: "USD", exchange: "NASDAQ", mic: "XNAS", timezone: "America/New_York" };
const bar = (date, close = 100) => ({ date, open: close, high: close + 1, low: close - 1, close, volume: 1000 });
async function setup(t) {
  const pg = new PGlite();
  t.after(() => pg.close());
  for (const file of ["0000_initial_schema.sql", "0001_better_auth.sql", "0002_amused_purple_man.sql"]) {
    await pg.exec(await readFile(new URL("../drizzle/" + file, import.meta.url), "utf8"));
  }
  return { pg, repo: marketRepository(drizzle(pg, { schema })) };
}
const now = new Date("2026-10-10T12:00:00Z");
const original = [bar("2026-08-03"), bar("2026-09-01"), bar("2026-10-09")];
test("reconciliation rejects a missing recent tail and preserves last-good observations", async (t) => {
  const { repo } = await setup(t);
  const provider = { reference: async () => reference, history: async () => original };
  await ingestSymbol(repo, provider, "AAPL", { now });
  const result = await ingestSymbol(repo, { ...provider, history: async () => original.slice(0, 1) }, "AAPL", { now, reconcile: true });
  assert.equal(result.status, "failed");
  assert.equal(result.code, "invalid_data");
  assert.deepEqual((await repo.history("AAPL")).map(b => b.date), original.map(b => b.date));
});
test("full replacement rolls back metadata and deleted history when inserts fail", async (t) => {
  const { repo } = await setup(t);
  await ingestSymbol(repo, { reference: async () => reference, history: async () => original }, "AAPL", { now });
  const token = "00000000-0000-4000-8000-000000000001";
  await repo.acquire("AAPL", token, now);
  await assert.rejects(repo.complete("AAPL", token, { ...reference, name: "Changed" },
    [bar("not-a-date")], "2026-10-09", true, now));
  assert.equal((await repo.reference("AAPL")).name, "Apple");
  assert.equal((await repo.history("AAPL")).length, 3);
  assert.equal((await repo.state("AAPL")).leaseToken, token);
});
test("expired and replaced leases cannot write or clear a newer lease", async (t) => {
  const { repo } = await setup(t);
  const first = "00000000-0000-4000-8000-000000000001";
  const second = "00000000-0000-4000-8000-000000000002";
  await repo.acquire("AAPL", first, now);
  const later = new Date(now.getTime() + 11 * 60_000);
  assert.equal(await repo.complete("AAPL", first, reference, original, "2026-10-09", true, later), false);
  assert.equal(await repo.acquire("AAPL", second, later), true);
  assert.equal(await repo.complete("AAPL", first, reference, original, "2026-10-09", true, later), false);
  await repo.fail("AAPL", first, "storage", later);
  await repo.release("AAPL", first);
  assert.equal((await repo.state("AAPL")).leaseToken, second);
  assert.equal(await repo.complete("AAPL", second, reference, original, "2026-10-09", true, later), true);
});
test("complete corrections remain idempotent and retry backoff blocks provider calls", async (t) => {
  const { repo } = await setup(t);
  let calls = 0;
  let bars = original;
  const provider = { reference: async () => reference, history: async () => { calls++; return bars; } };
  await ingestSymbol(repo, provider, "AAPL", { now });
  bars = original.map(b => bar(b.date, 50));
  await ingestSymbol(repo, provider, "AAPL", { now, reconcile: true });
  await ingestSymbol(repo, provider, "AAPL", { now, reconcile: true });
  assert.equal((await repo.history("AAPL")).length, 3);
  assert.ok((await repo.history("AAPL")).every(b => b.close === 50));
  const failed = { ...provider, history: async () => { throw Error("private"); } };
  await ingestSymbol(repo, failed, "AAPL", { now, reconcile: true });
  const before = calls;
  assert.equal((await ingestSymbol(repo, provider, "AAPL", { now, reconcile: true })).status, "busy");
  assert.equal(calls, before);
  assert.equal((await ingestSymbol(repo, provider, "AAPL", { now: new Date(now.getTime() + 16 * 60_000), reconcile: true })).status, "updated");
});
test("job leases renew beyond ten minutes but cannot revive expired or stolen ownership", async (t) => {
  const { repo } = await setup(t);
  const token = "00000000-0000-4000-8000-000000000003";
  const other = "00000000-0000-4000-8000-000000000004";
  await repo.acquire("__market_sync__", token, now);
  for (const minutes of [8, 16, 24]) {
    const time = new Date(now.getTime() + minutes * 60_000);
    assert.equal(await repo.renew("__market_sync__", token, time), true);
    assert.equal(await repo.acquire("__market_sync__", other, time), false);
  }
  const expired = new Date(now.getTime() + 35 * 60_000);
  assert.equal(await repo.renew("__market_sync__", token, expired), false);
  assert.equal(await repo.acquire("__market_sync__", other, expired), true);
  assert.equal(await repo.renew("__market_sync__", token, expired), false);
  await repo.release("__market_sync__", token);
  assert.equal((await repo.state("__market_sync__")).leaseToken, other);
});

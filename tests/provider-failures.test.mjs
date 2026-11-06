import assert from "node:assert/strict";
import test from "node:test";
import { twelveData, normalizeBars } from "../src/lib/market-data/twelve-data.ts";
import { readPrices } from "../src/lib/market-data/read.ts";
import { ingestSymbol } from "../src/lib/market-data/ingest.ts";
const reference = { symbol: "AAPL", name: "Apple", providerSymbol: "AAPL", currency: "USD", exchange: "NASDAQ", mic: "XNAS", timezone: "America/New_York" };
const raw = { datetime: "2026-10-09", open: "10", high: "12", low: "9", close: "11", volume: "100" };
const meta = { symbol: "AAPL", currency: "USD", interval: "1day", mic_code: "XNAS", exchange_timezone: "America/New_York" };
const now = new Date("2026-10-14T12:00:00Z");
test("history adapter enforces request basis and safely rejects malformed provider payloads", async () => {
  let url;
  const provider = twelveData("test-only", async input => {
    url = new URL(input);
    return Response.json({ meta, values: [raw] });
  });
  const rows = await provider.history(reference, "2026-10-01", "2026-10-13");
  assert.equal(rows[0].close, 11);
  for (const [key, expected] of Object.entries({ interval: "1day", adjust: "splits", order: "asc", mic_code: "XNAS", start_date: "2026-10-01", end_date: "2026-10-13 23:59:59" })) {
    assert.equal(url.searchParams.get(key), expected);
  }
  for (const body of [
    {}, { meta, values: null }, { meta: { ...meta, currency: "EUR" }, values: [raw] },
    { meta: { ...meta, mic_code: "OTHER" }, values: [raw] },
    { meta: { ...meta, exchange_timezone: "Other" }, values: [raw] },
    { meta, values: [{ ...raw, volume: "1.5" }] },
  ]) {
    await assert.rejects(twelveData("test-only", async () => Response.json(body)).history(reference, "2026-10-01", "2026-10-13"),
      error => error.code === "invalid_data" && !error.message.includes("test-only"));
  }
  await assert.rejects(twelveData("test-only", async () => new Response("private invalid JSON")).history(reference, "2026-10-01", "2026-10-13"),
    error => error.code === "invalid_data" && !error.message.includes("private"));
  await assert.rejects(twelveData("test-only", async () => { throw new DOMException("private timeout", "TimeoutError"); }).history(reference, "2026-10-01", "2026-10-13"),
    error => error.code === "network" && !error.message.includes("private"));
});
test("reference ambiguity and incomplete identity fail rather than selecting an arbitrary listing", async () => {
  const listing = { symbol: "AAPL", instrument_name: "Apple", exchange: "NASDAQ", mic_code: "XNAS", currency: "USD", country: "United States", instrument_type: "Common Stock", exchange_timezone: "America/New_York" };
  for (const data of [[], [listing, { ...listing, mic_code: "OTHER" }], [{ ...listing, exchange_timezone: null }]]) {
    await assert.rejects(twelveData("test-only", async () => Response.json({ data })).reference("AAPL"));
  }
});
test("null OHLCV stays null through normalization and persisted reads without fabricating a quote", async () => {
  const history = normalizeBars([raw, { datetime: "2026-10-12", open: null, high: null, low: null, close: null, volume: null }], "2026-10-01", "2026-10-13");
  const repo = { reference: async () => reference, history: async () => history, state: async () => ({ succeededAt: now }) };
  const data = await readPrices(repo, "AAPL", now);
  assert.equal(data.quote, null);
  assert.deepEqual(data.history.at(-1), { date: "2026-10-12", open: null, high: null, low: null, close: null, volume: null });
  history[1].close = 12;
  history[0].close = null;
  assert.equal((await readPrices(repo, "AAPL", now)).quote.previousClose, null);
});
test("freshness handles exact age boundaries, old history, error state and absent refresh state", async () => {
  let date = "2026-10-13";
  let state = { succeededAt: new Date(now.getTime() - 36 * 60 * 60_000) };
  const repo = { reference: async () => reference, history: async () => [{ date, close: 100, volume: 0 }], state: async () => state };
  const status = async () => (await readPrices(repo, "AAPL", now)).freshness.status;
  assert.equal(await status(), "current");
  state.succeededAt = new Date(state.succeededAt.getTime() - 1);
  assert.equal(await status(), "stale");
  state = { succeededAt: now };
  date = "2026-10-09";
  assert.equal(await status(), "current");
  date = "2026-10-08";
  assert.equal(await status(), "stale");
  date = "2026-10-13";
  state.errorCode = "network";
  assert.equal(await status(), "stale");
  state = null;
  assert.equal(await status(), "stale");
});
test("read failures reject, while acquired ingestion failures record safe storage codes and do not complete", async () => {
  for (const method of ["reference", "history", "state"]) {
    const repo = { reference: async () => reference, history: async () => [], state: async () => null };
    repo[method] = async () => { throw Error("private-storage"); };
    await assert.rejects(readPrices(repo, "AAPL", now), /private-storage/);
  }
  for (const method of ["history", "complete"]) {
    const failures = [];
    const repo = {
      state: async () => null, acquire: async () => true,
      history: async () => [],
      complete: async () => true,
      fail: async (_symbol, _token, code) => failures.push(code),
    };
    repo[method] = async () => { throw Error("private-storage"); };
    const provider = { reference: async () => reference, history: async () => normalizeBars([raw], "2026-10-01", "2026-10-13") };
    const result = await ingestSymbol(repo, provider, "AAPL", { now });
    assert.deepEqual(result, { symbol: "AAPL", status: "failed", bars: 0, code: "storage" });
    assert.deepEqual(failures, ["storage"]);
    assert.ok(!JSON.stringify(result).includes("private"));
  }
});

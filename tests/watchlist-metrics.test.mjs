import assert from "node:assert/strict";
import test from "node:test";
import { watchlistRows } from "../src/lib/watchlists/rows.ts";
import { sortWatchlistRows } from "../src/lib/watchlists/sorting.ts";
import { calculateMetrics } from "../src/lib/metrics/index.ts";
import { getStockPrices } from "./fixtures/demo-prices.ts";

const stocks = [{ symbol: "AAPL", name: "Apple" }, { symbol: "MSFT", name: "Microsoft" }, { symbol: "NVDA", name: "Nvidia" }];

test("watchlists reuse full stock-page metric history and keep missing data unavailable", async () => {
  const rows = await watchlistRows(stocks, getStockPrices);
  const data = await getStockPrices("AAPL");
  assert.deepEqual(rows[0].metrics, calculateMetrics(data.history, data.history.at(-1).date));
  assert.equal(rows[0].price, data.quote.price);
  assert.equal(rows[0].metrics.relativeVolume.reason, "missing_volume");
  assert.equal(rows[2].price, null);
  assert.equal(rows[2].metrics.return1d.reason, "insufficient_history");
});

test("shared symbols fetch once, individual failures preserve all other rows", async () => {
  const calls = [];
  const rows = await watchlistRows([...stocks, stocks[0]], async (symbol) => {
    calls.push(symbol);
    if (symbol === "MSFT") throw new Error("provider unavailable");
    return getStockPrices(symbol);
  });
  assert.deepEqual(calls, ["AAPL", "MSFT", "NVDA"]);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].dataError, false);
  assert.equal(rows[1].dataError, true);
  assert.equal(rows[1].price, null);
  assert.equal(rows[1].metrics.return1d.value, null);
});

test("default watchlist reads batch unique symbols and preserves per-symbol failures", async () => {
  const calls = [];
  const rows = await watchlistRows([...stocks, stocks[0]], undefined, async (symbols) => {
    calls.push(symbols);
    return new Map([
      ["AAPL", { status: "fulfilled", value: await getStockPrices("AAPL") }],
      ["MSFT", { status: "rejected", reason: new Error("unavailable") }],
      ["NVDA", { status: "fulfilled", value: await getStockPrices("NVDA") }],
    ]);
  });
  assert.deepEqual(calls, [["AAPL", "MSFT", "NVDA"]]);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].dataError, false);
  assert.equal(rows[1].dataError, true);
  assert.equal(rows[2].dataError, false);
});

test("empty lists never fetch and invalid quotes are not rendered as prices", async () => {
  assert.deepEqual(await watchlistRows([], () => { throw new Error("should not fetch"); }), []);
  for (const price of [0, -1, NaN, Infinity]) {
    const [row] = await watchlistRows([stocks[0]], async () => ({ currency: "USD", source: "demo", quote: { price, asOf: "2026-10-02", previousClose: null }, history: [] }));
    assert.equal(row.price, null);
  }
});

test("all numeric columns sort raw values, keep null last in both directions, and do not mutate", async () => {
  const rows = await watchlistRows(stocks, getStockPrices);
  const original = structuredClone(rows);
  for (const key of ["price", "return1d", "return20d", "relativeVolume", "volatility20d"]) {
    const value = (row) => key === "price" ? row.price : row.metrics[key].value;
    for (const direction of ["asc", "desc"]) {
      const sorted = sortWatchlistRows(rows, key, direction);
      const present = sorted.filter((row) => value(row) !== null);
      assert.deepEqual(sorted.slice(0, present.length), present);
      if (present.length === 2) assert.ok(direction === "asc" ? value(present[0]) <= value(present[1]) : value(present[0]) >= value(present[1]));
    }
  }
  assert.deepEqual(rows, original);
  assert.deepEqual(sortWatchlistRows(rows, "symbol", "desc").map((row) => row.symbol), ["NVDA", "MSFT", "AAPL"]);
});

test("numeric sorting treats zero and negatives as valid and breaks ties by symbol", async () => {
  const base = (await watchlistRows([stocks[0]], getStockPrices))[0];
  const rows = [
    { ...base, symbol: "Z", price: 0 }, { ...base, symbol: "A", price: 0 },
    { ...base, symbol: "B", price: -0.1 }, { ...base, symbol: "N", price: null },
  ];
  assert.deepEqual(sortWatchlistRows(rows, "price", "asc").map((row) => row.symbol), ["B", "A", "Z", "N"]);
  assert.deepEqual(sortWatchlistRows(rows, "price", "desc").map((row) => row.symbol), ["A", "Z", "B", "N"]);
});

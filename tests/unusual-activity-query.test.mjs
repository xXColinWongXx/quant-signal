import assert from "node:assert/strict";
import test from "node:test";
import { listStocks } from "./fixtures/demo-catalog.ts";
import { getUnusualActivity } from "../src/lib/unusual-activity/query.ts";
import { getStockPrices } from "./fixtures/demo-prices.ts";
import { calculateAnomalies } from "../src/lib/anomalies/index.ts";
import { calculateMetrics } from "../src/lib/metrics/index.ts";

test("full catalog is independent of search limits and cannot be mutated by callers", () => {
  const stocks = listStocks();
  assert.equal(stocks.length, 12);
  stocks[0].symbol = "changed";
  assert.equal(listStocks()[0].symbol, "AAPL");
});
test("current demo has zero flags, two partially evaluated stocks, and ten unavailable", async () => {
  const report = await getUnusualActivity(listStocks(), getStockPrices);
  assert.deepEqual(report.coverage, { total: 12, evaluated: 2, complete: 0, unavailable: 10, failed: 0 });
  assert.equal(report.status, "partial");
  assert.deepEqual(report.flagged, []);
  const data = await getStockPrices("AAPL");
  const apple = report.rows.find((row) => row.symbol === "AAPL");
  assert.deepEqual(apple.anomalies, calculateAnomalies(data.history, data.history.at(-1).date));
  assert.deepEqual(apple.metrics, calculateMetrics(data.history, data.history.at(-1).date));
});
test("individual failures preserve successful rows; all failures are an error, not no results", async () => {
  const stocks = listStocks().slice(0, 2);
  const partial = await getUnusualActivity(stocks, async (symbol) => {
    if (symbol === "AMZN") throw new Error("private provider details");
    return getStockPrices(symbol);
  });
  assert.equal(partial.status, "partial");
  assert.equal(partial.coverage.failed, 1);
  assert.equal(partial.coverage.evaluated, 1);
  assert.ok(!JSON.stringify(partial).includes("private provider details"));
  assert.equal((await getUnusualActivity(stocks, async () => { throw new Error("offline"); })).status, "error");
});
test("duplicate symbols load once and empty universes perform no requests", async () => {
  const stock = listStocks()[0];
  let calls = 0;
  await getUnusualActivity([stock, stock], async (symbol) => { calls++; return getStockPrices(symbol); });
  assert.equal(calls, 1);
  assert.deepEqual((await getUnusualActivity([], async () => { throw new Error("unexpected"); })).coverage,
    { total: 0, evaluated: 0, complete: 0, unavailable: 0, failed: 0 });
});

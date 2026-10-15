import { getStockPrices } from "./fixtures/demo-prices.ts";
import { listStocks } from "./fixtures/demo-catalog.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { getUnusualActivity } from "../src/lib/unusual-activity/query.ts";
import { parseScreenerQuery } from "../src/lib/screener/filters.ts";
import { evaluateStock, screenRows, smaComparison, sortScreenerRows } from "../src/lib/screener/evaluate.ts";
const state = (params = {}) => parseScreenerQuery(params).state;
const value = (value) => ({ value, reason: null });
const report = await getUnusualActivity(listStocks(), getStockPrices);
const base = report.rows[0];
test("no filters includes all successful catalog rows, not only anomaly flags", () => {
  assert.equal(report.flagged.length, 0);
  assert.equal(screenRows(report.rows, state()).matches.length, 12);
});
test("percentage conversion, all operators, and boundary equality are exact", () => {
  const row = { ...base, metrics: { ...base.metrics, return1d: value(0.1) } };
  for (const [operator, status] of [["gt", "no_match"], ["gte", "match"], ["lt", "no_match"], ["lte", "match"]]) {
    assert.equal(evaluateStock(row, state({ return1d: "10", return1dOp: operator })).status, status);
  }
});
test("AND combines filters and missing active metrics never satisfy negative comparisons", () => {
  const row = { ...base, metrics: { ...base.metrics, return1d: value(0.1), return20d: value(-0.1) } };
  assert.equal(evaluateStock(row, state({ return1d: "5", return20d: "0" })).status, "no_match");
  assert.equal(evaluateStock(row, state({ relVolume: "2", relVolumeOp: "lt" })).status, "unavailable");
  assert.equal(screenRows(report.rows, state({ relVolume: "2" })).counts.unavailable, 12);
});
test("SMA comparisons distinguish equality, missing price, and mismatched dates", () => {
  const row = { ...base, price: 100, priceAsOf: base.metrics.asOf, metrics: { ...base.metrics, sma20: value(100), sma50: value(99) } };
  assert.equal(smaComparison(row, "aboveSma20").value, false);
  assert.equal(evaluateStock(row, state({ aboveSma20: "false", aboveSma50: "true" })).status, "match");
  assert.equal(evaluateStock({ ...row, price: null }, state({ aboveSma20: "false" })).status, "unavailable");
  assert.equal(smaComparison({ ...row, priceAsOf: "2000-01-01" }, "aboveSma50").value, null);
});
test("sorting preserves signed values, null-last order, ties, and input immutability", () => {
  const rows = [
    { ...base, symbol: "Z", metrics: { ...base.metrics, return1d: value(0) } },
    { ...base, symbol: "A", metrics: { ...base.metrics, return1d: value(0) } },
    { ...base, symbol: "B", metrics: { ...base.metrics, return1d: value(-0.1) } },
    { ...base, symbol: "N", metrics: { ...base.metrics, return1d: { value: null, reason: "insufficient_history" } } },
  ];
  const before = structuredClone(rows);
  assert.deepEqual(sortScreenerRows(rows, state({ sort: "return1d" })).map((r) => r.symbol), ["B", "A", "Z", "N"]);
  assert.deepEqual(sortScreenerRows(rows, state({ sort: "return1d", direction: "desc" })).map((r) => r.symbol), ["A", "Z", "B", "N"]);
  assert.deepEqual(rows, before);
});
test("failed loads are distinct from missing filter data and never match", () => {
  const screened = screenRows([{ ...base, failed: true }], state());
  assert.equal(screened.matches.length, 0);
  assert.equal(screened.counts.failed, 1);
  assert.equal(screened.counts.unavailable, 0);
});

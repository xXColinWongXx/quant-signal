import assert from "node:assert/strict";
import test from "node:test";
import { calculateMetrics } from "../src/lib/metrics/index.ts";
import { getStockPrices } from "../src/lib/market-data/service.ts";

const keys = ["return1d", "return5d", "return20d", "sma20", "sma50", "relativeVolume", "volatility20d"];

test("demo history supplies six price metrics but never fabricates relative volume", async () => {
  for (const symbol of ["AAPL", "MSFT"]) {
    const { history } = await getStockPrices(symbol);
    const before = structuredClone(history);
    const metrics = calculateMetrics(history, history.at(-1).date);
    assert.equal(metrics.asOf, "2026-10-02");
    for (const key of keys.filter((key) => key !== "relativeVolume")) {
      assert.equal(metrics[key].reason, null);
      assert.ok(Number.isFinite(metrics[key].value));
    }
    assert.deepEqual(metrics.relativeVolume, { value: null, reason: "missing_volume" });
    assert.deepEqual(history, before);
    assert.equal(metrics.return1d.value, history.at(-1).close / history.at(-2).close - 1);
  }
});

test("empty provider history produces seven unavailable metrics", async () => {
  const { history } = await getStockPrices("NVDA");
  const metrics = calculateMetrics(history, null);
  assert.equal(metrics.asOf, null);
  for (const key of keys) assert.deepEqual(metrics[key], { value: null, reason: "insufficient_history" });
});

test("snapshot evaluation is explicit and cannot use future information", async () => {
  const { history } = await getStockPrices("AAPL");
  const asOf = history[75].date;
  assert.deepEqual(calculateMetrics(history, asOf), calculateMetrics(history.slice(0, 76), asOf));
  const missingDate = calculateMetrics(history, null);
  for (const key of keys) assert.equal(missingDate[key].reason, "missing_evaluation_date");
});

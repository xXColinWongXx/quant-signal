import assert from "node:assert/strict";
import test from "node:test";
import { percentileRank, volatilityPercentile } from "../src/lib/anomalies/percentiles.ts";
import { realizedVolatility } from "../src/lib/metrics/volatility.ts";
test("midpoint percentiles handle ties, extremes, and constant series", () => {
  assert.equal(percentileRank(2, [1, 2, 2, 3]).value, 50);
  assert.equal(percentileRank(0, [1, 2, 3]).value, 0);
  assert.equal(percentileRank(4, [1, 2, 3]).value, 100);
  assert.equal(percentileRank(7, [7, 7, 7]).value, 50);
  assert.equal(percentileRank(1, []).reason, "insufficient_history");
  assert.equal(percentileRank(NaN, [1, 2]).reason, "non_finite_result");
});
test("volatility percentile compares exactly 60 preceding rolling windows", () => {
  const history = Array.from({ length: 81 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10), close: 100 + i + Math.sin(i) * (i / 10 + 1) }));
  const prior = history.slice(20, -1).map((p) => realizedVolatility(history, p.date).value);
  const current = realizedVolatility(history, history.at(-1).date).value;
  assert.equal(volatilityPercentile(history, history.at(-1).date).value, percentileRank(current, prior).value);
  assert.equal(volatilityPercentile(history.slice(1), history.at(-1).date).reason, "insufficient_history");
});

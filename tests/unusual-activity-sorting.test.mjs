import assert from "node:assert/strict";
import test from "node:test";
import { sortActivity, activitySortOptions } from "../src/lib/unusual-activity/sorting.ts";
import { calculateMetrics } from "../src/lib/metrics/index.ts";
import { classifyAnomalies } from "../src/lib/anomalies/index.ts";
const result = (value) => value === null ? { value: null, reason: "insufficient_history" } : { value, reason: null };
function row(symbol, n) {
  return { symbol, name: symbol, metrics: { ...calculateMetrics([], null), return1d: result(n), return20d: result(n), relativeVolume: result(n), volatility20d: result(n) },
    anomalies: classifyAnomalies({ returnZScore: result(n), volumeZScore: result(n), relativeVolume: result(n), volatilityPercentile: result(n) }, null) };
}
test("default ordering ranks signed return z-scores by magnitude without mutating rows", () => {
  const rows = [row("A", 3), row("B", -4), row("C", null)];
  const before = structuredClone(rows);
  assert.deepEqual(sortActivity(rows).map((r) => r.symbol), ["B", "A", "C"]);
  assert.deepEqual(rows, before);
});
test("all numeric sorts keep unavailable values last and resolve equal values alphabetically", () => {
  const rows = [row("Z", 0), row("A", 0), row("M", null), row("B", 1)];
  for (const option of activitySortOptions.filter((item) => item.value !== "symbol")) {
    assert.deepEqual(sortActivity(rows, option.value).map((r) => r.symbol), ["B", "A", "Z", "M"]);
  }
  assert.deepEqual(sortActivity(rows, "symbol").map((r) => r.symbol), ["A", "B", "M", "Z"]);
});
test("momentum and volume sorts preserve sign while daily moves use magnitude", () => {
  const rows = [row("A", -5), row("B", 2)];
  assert.deepEqual(sortActivity(rows, "return1d").map((r) => r.symbol), ["A", "B"]);
  for (const key of ["return20d", "volumeZScore"]) assert.deepEqual(sortActivity(rows, key).map((r) => r.symbol), ["B", "A"]);
});

import assert from "node:assert/strict";
import test from "node:test";
import { historicalBaseline } from "../src/lib/anomalies/baselines.ts";
import { sampleDeviation } from "../src/lib/metrics/statistics.ts";
const history = Array.from({ length: 90 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), close: 100 + i + Math.sin(i), volume: 100 + i }));
test("sample deviation uses n-1 and remains finite for large values", () => {
  assert.equal(sampleDeviation([1, 2, 3]), 1);
  assert.equal(sampleDeviation([3, 3, 3]), 0);
  assert.ok(Number.isFinite(sampleDeviation([1e200, 2e200, 3e200])));
});
test("baselines require warmup plus prior window plus current observation", () => {
  for (const [kind, count, needed] of [["return", 60, 62], ["volume", 20, 21], ["volatility", 60, 81]]) {
    const exact = history.slice(-needed);
    assert.equal(historicalBaseline(exact.slice(1), exact.at(-1).date, count, kind).reason, "insufficient_history");
    assert.equal(historicalBaseline(exact, exact.at(-1).date, count, kind).prior.length, count);
  }
});
test("current and future observations never enter the prior baseline", () => {
  const asOf = history[80].date;
  const before = historicalBaseline(history, asOf, 20, "volume");
  const changed = history.map((point, i) => ({ ...point, volume: i >= 80 ? 99999 : point.volume }));
  const after = historicalBaseline(changed.reverse(), asOf, 20, "volume");
  assert.deepEqual(before.prior, after.prior);
  assert.notEqual(before.current, after.current);
  assert.deepEqual(before.prior, history.slice(60, 80).map((p) => p.volume));
});

import assert from "node:assert/strict";
import test from "node:test";
import { zScore, returnZScore, volumeZScore } from "../src/lib/anomalies/z-scores.ts";
const point = (i, close, volume) => ({ date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10), close, volume });
test("z-score uses sample deviation and preserves signed direction", () => {
  assert.ok(Math.abs(zScore(4, [1, 2, 3]).value - 2) < 1e-12);
  assert.ok(Math.abs(zScore(0, [1, 2, 3]).value + 2) < 1e-12);
  assert.ok(Math.abs(zScore(4e200, [1e200, 2e200, 3e200]).value - 2) < 1e-12);
});
test("constant, short, and non-finite baselines are explicitly unavailable", () => {
  for (const current of [0, 3, 999]) assert.equal(zScore(current, [3, 3, 3]).reason, "zero_standard_deviation");
  assert.equal(zScore(5, [0, 0]).reason, "zero_standard_deviation");
  assert.equal(zScore(1, [2]).reason, "insufficient_history");
  assert.equal(zScore(Infinity, [1, 2]).reason, "non_finite_result");
});
test("return z-score compares current return only against the chosen prior returns", () => {
  const history = [100, 110, 99, 99, 118.8].map((close, i) => point(i, close));
  const result = returnZScore(history, history.at(-1).date, 3);
  assert.ok(Math.abs(result.value - 2) < 1e-12); // prior +10%, -10%, 0%; current +20%
});
test("volume z-score excludes current volume and accepts genuine zero volume", () => {
  const history = [1, 2, 3, 4].map((volume, i) => point(i, null, volume));
  assert.ok(Math.abs(volumeZScore(history, history.at(-1).date, 3).value - 2) < 1e-12);
  history.at(-1).volume = 0;
  assert.ok(Math.abs(volumeZScore(history, history.at(-1).date, 3).value + 2) < 1e-12);
  history[1].volume = undefined;
  assert.equal(volumeZScore(history, history.at(-1).date, 3).reason, "missing_volume");
});

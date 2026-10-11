import assert from "node:assert/strict";
import test from "node:test";
import { classifyAnomalies } from "../src/lib/anomalies/index.ts";
const value = (value) => ({ value, reason: null });
const base = { returnZScore: value(0), volumeZScore: value(0), relativeVolume: value(1), volatilityPercentile: value(50) };
test("inclusive thresholds generate transparent reasons for all four rules", () => {
  const result = classifyAnomalies({ returnZScore: value(-2), volumeZScore: value(2), relativeVolume: value(2), volatilityPercentile: value(80) }, "2026-01-01");
  assert.equal(result.status, "flagged");
  assert.deepEqual(result.reasons.map((r) => r.label), ["Large Price Move", "Elevated Volume", "High Relative Volume", "Elevated Volatility"]);
  assert.equal(result.reasons[0].result.value, -2);
  assert.equal(result.reasons[0].absolute, true);
});
test("just-below boundaries and negative volume z-scores do not trigger", () => {
  const result = classifyAnomalies({ returnZScore: value(1.999), volumeZScore: value(-9), relativeVolume: value(1.999), volatilityPercentile: value(79.999) }, null);
  assert.equal(result.status, "not_flagged");
  assert.deepEqual(result.reasons, []);
});
test("partial and absent data are distinguishable from fully evaluated normal conditions", () => {
  const missing = { value: null, reason: "missing_volume" };
  const partial = { ...base, volumeZScore: missing, relativeVolume: missing };
  assert.equal(classifyAnomalies(base, null).status, "not_flagged");
  assert.equal(classifyAnomalies(partial, null).status, "incomplete");
  assert.equal(classifyAnomalies({ ...partial, returnZScore: value(3) }, null).status, "flagged");
  assert.equal(classifyAnomalies(Object.fromEntries(Object.keys(base).map((key) => [key, missing])), null).status, "unavailable");
});
test("configuration changes thresholds without changing measurements and rejects invalid choices", () => {
  const measurement = { ...base, returnZScore: value(2.5) };
  assert.equal(classifyAnomalies(measurement, null, { returnZThreshold: 3 }).status, "not_flagged");
  for (const config of [{ returnLookback: 1 }, { volumeLookback: 2.5 }, { volatilityLookback: Infinity }, { returnZThreshold: NaN }, { relativeVolumeThreshold: -1 }, { volatilityPercentileThreshold: 101 }]) {
    assert.throws(() => classifyAnomalies(base, null, config), RangeError);
  }
});

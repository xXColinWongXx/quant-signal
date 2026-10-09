import assert from "node:assert/strict";
import test from "node:test";
import { relativeVolume } from "../src/lib/metrics/relative-volume.ts";
import { realizedVolatility } from "../src/lib/metrics/volatility.ts";

function observations(returns = Array(20).fill(0)) {
  let close = 100;
  return [0, ...returns].map((value, index) => {
    if (index) close *= 1 + value;
    return { date: new Date(Date.UTC(2026, 0, index + 1)).toISOString().slice(0, 10), close, volume: 100 };
  });
}
const asOf = "2026-01-21";
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);

test("relative volume uses exactly 20 PRIOR sessions, excluding current volume", () => {
  const history = observations();
  history[20].volume = 2000;
  assert.equal(relativeVolume(history, asOf).value, 20);
  assert.equal(relativeVolume([{ date: "2025-12-31", close: 100, volume: 1000000 }, ...history], asOf).value, 20);
  history[20].volume = 0;
  assert.deepEqual(relativeVolume(history, asOf), { value: 0, reason: null });
});

test("relative volume needs 21 volumes and never invents or skips missing volume", () => {
  const history = observations();
  assert.equal(relativeVolume(history.slice(1), asOf).reason, "insufficient_history");
  for (const value of [null, undefined]) {
    history[10].volume = value;
    assert.equal(relativeVolume(history, asOf).reason, "missing_volume");
  }
  for (const value of [-1, NaN, Infinity]) {
    history[10].volume = value;
    assert.equal(relativeVolume(history, asOf).reason, "invalid_volume");
  }
  assert.equal(relativeVolume(observations().map((point) => ({ ...point, volume: 0 })), asOf).reason, "zero_volume_baseline");
});

test("volume and price metrics validate their own fields independently", () => {
  assert.equal(relativeVolume(observations().map((point) => ({ ...point, close: null })), asOf).value, 1);
  assert.equal(realizedVolatility(observations().map((point) => ({ ...point, volume: null })), asOf).value, 0);
});

test("volatility uses sample SD of 20 simple returns, annualized by sqrt(252)", () => {
  const history = observations(Array.from({ length: 20 }, (_, i) => i % 2 ? -0.1 : 0.1));
  // Ten +10% and ten -10% returns: mean=0, sum of squared deviations=0.2.
  near(realizedVolatility(history, asOf).value, Math.sqrt(0.2 / 19) * Math.sqrt(252));
});

test("volatility includes the current return and ignores older/future observations", () => {
  const history = observations([...Array(19).fill(0), 0.1]);
  near(realizedVolatility(history, asOf).value, Math.sqrt(0.0005 * 252));
  const extended = [
    { date: "2025-12-31", close: 1, volume: 999 }, ...history,
    { date: "2026-01-22", close: 999999, volume: 999999 },
  ];
  assert.deepEqual(realizedVolatility(extended, asOf), realizedVolatility(history, asOf));
  assert.deepEqual(relativeVolume(extended, asOf), relativeVolume(history, asOf));
});

test("volatility requires 21 valid closes and returns zero for a constant series", () => {
  const history = observations();
  assert.equal(realizedVolatility(history.slice(1), asOf).reason, "insufficient_history");
  assert.deepEqual(realizedVolatility(history, asOf), { value: 0, reason: null });
  assert.deepEqual(realizedVolatility(observations(Array(20).fill(1)), asOf), { value: 0, reason: null });
  history[10].close = null;
  assert.equal(realizedVolatility(history, asOf).reason, "missing_close");
  history[10].close = 0;
  assert.equal(realizedVolatility(history, asOf).reason, "invalid_close");
});

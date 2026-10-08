import assert from "node:assert/strict";
import test from "node:test";
import { calculateReturn } from "../src/lib/metrics/returns.ts";
import { simpleMovingAverage } from "../src/lib/metrics/moving-averages.ts";

const history = Array.from({ length: 51 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
  close: 100 + i,
}));
const asOf = history.at(-1).date;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);

test("1D, 5D, and 20D returns use session endpoints and decimal units", () => {
  near(calculateReturn(history, 1, asOf).value, 150 / 149 - 1);
  near(calculateReturn(history, 5, asOf).value, 150 / 145 - 1);
  near(calculateReturn(history, 20, asOf).value, 150 / 130 - 1);
});

test("moving averages include the evaluation close and exactly N observations", () => {
  assert.equal(simpleMovingAverage(history, 20, asOf).value, 140.5);
  assert.equal(simpleMovingAverage(history, 50, asOf).value, 125.5);
});

test("returns require N+1 observations; moving averages require N", () => {
  for (const period of [1, 5, 20]) {
    assert.equal(calculateReturn(history.slice(-period), period, asOf).reason, "insufficient_history");
    assert.equal(calculateReturn(history.slice(-(period + 1)), period, asOf).reason, null);
  }
  for (const period of [20, 50]) {
    assert.equal(simpleMovingAverage(history.slice(-(period - 1)), period, asOf).reason, "insufficient_history");
    assert.equal(simpleMovingAverage(history.slice(-period), period, asOf).reason, null);
  }
});

test("negative and flat returns remain valid values", () => {
  const points = [{ date: "2026-01-01", close: 100 }, { date: "2026-01-02", close: 90 }];
  near(calculateReturn(points, 1, "2026-01-02").value, -0.1);
  points[1].close = 100;
  assert.deepEqual(calculateReturn(points, 1, "2026-01-02"), { value: 0, reason: null });
});

test("sorting never mutates input and future values cannot change a past result", () => {
  const reversed = Object.freeze(history.toReversed().map(Object.freeze));
  assert.deepEqual(simpleMovingAverage(reversed, 20, asOf), simpleMovingAverage(history, 20, asOf));
  const future = [...history, { date: "2026-12-01", close: 999999 }];
  assert.deepEqual(calculateReturn(future, 5, asOf), calculateReturn(history, 5, asOf));
  assert.deepEqual(simpleMovingAverage(future, 50, asOf), simpleMovingAverage(history, 50, asOf));
  assert.equal(reversed[0].date, asOf);
});

test("missing or invalid closes inside a window are not skipped", () => {
  const points = history.map((point) => ({ ...point }));
  points[40].close = null;
  assert.equal(calculateReturn(points, 20, asOf).reason, "missing_close");
  assert.equal(simpleMovingAverage(points, 20, asOf).reason, "missing_close");
  for (const invalid of [0, -1, NaN, Infinity]) {
    points[40].close = invalid;
    assert.equal(calculateReturn(points, 20, asOf).reason, "invalid_close");
  }
  assert.equal(calculateReturn(points, 1, asOf).reason, null);
});

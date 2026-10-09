import assert from "node:assert/strict";
import test from "node:test";
import { calculateMetrics } from "../src/lib/metrics/index.ts";
import { calculateReturn } from "../src/lib/metrics/returns.ts";
import { simpleMovingAverage } from "../src/lib/metrics/moving-averages.ts";
import { relativeVolume } from "../src/lib/metrics/relative-volume.ts";
import { realizedVolatility } from "../src/lib/metrics/volatility.ts";

function history(length = 60) {
  return Array.from({ length }, (_, i) => ({
    date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
    close: 100 + i,
    volume: 100,
  }));
}
const results = (snapshot) => Object.entries(snapshot).filter(([key]) => key !== "asOf").map(([, result]) => result);

test("all metrics reject duplicate eligible dates, even identical observations", () => {
  const points = history();
  const snapshot = calculateMetrics([...points, { ...points[0] }], points.at(-1).date);
  for (const result of results(snapshot)) assert.deepEqual(result, { value: null, reason: "duplicate_date" });
});

test("all metrics reject invalid calendar dates and malformed evaluation dates", () => {
  for (const date of ["2026-02-30", "2026-02-29", "2026-13-01", "2026-01-01T00:00:00Z", "not-a-date"]) {
    const points = history();
    points[0].date = date;
    for (const result of results(calculateMetrics(points, "2026-03-01"))) assert.equal(result.reason, "invalid_date");
    for (const result of results(calculateMetrics(history(), date))) assert.equal(result.reason, "invalid_date");
  }
  assert.equal(calculateReturn([{ date: "2024-02-28", close: 100 }, { date: "2024-02-29", close: 110 }], 1, "2024-02-29").reason, null);
});

test("an absent evaluation session is not silently replaced by a prior date", () => {
  for (const result of results(calculateMetrics(history(), "2026-03-02"))) assert.equal(result.reason, "missing_evaluation_date");
  for (const result of results(calculateMetrics(history(), "2025-12-31"))) assert.equal(result.reason, "insufficient_history");
});

test("future duplicates and invalid future values cannot contaminate an earlier evaluation", () => {
  const points = history();
  const asOf = points.at(-1).date;
  const future = { date: "2026-12-31", close: NaN, volume: -1 };
  assert.deepEqual(calculateMetrics([...points, future, { ...future }], asOf), calculateMetrics(points, asOf));
});

test("every metric accepts unsorted immutable input without mutating it", () => {
  const points = history();
  const reversed = Object.freeze(points.toReversed().map(Object.freeze));
  assert.deepEqual(calculateMetrics(reversed, points.at(-1).date), calculateMetrics(points, points.at(-1).date));
  assert.equal(reversed[0].date, points.at(-1).date);
});

test("calendar gaps count only supplied observations; they are not filled", () => {
  const points = [
    { date: "2026-01-02", close: 100 },
    { date: "2026-01-05", close: 110 },
    { date: "2026-01-09", close: 121 },
  ];
  assert.ok(Math.abs(calculateReturn(points, 1, "2026-01-09").value - 0.1) < 1e-12);
  assert.equal(calculateReturn(points, 5, "2026-01-09").reason, "insufficient_history");
});

test("invalid values outside a metric window do not affect it", () => {
  const points = history();
  const expected = calculateMetrics(points, points.at(-1).date);
  points[0].close = null;
  points[0].volume = null;
  assert.deepEqual(calculateMetrics(points, points.at(-1).date), expected);
});

test("price and volume validity stay independent when current values are invalid", () => {
  const points = history();
  points.at(-1).volume = -1;
  assert.equal(relativeVolume(points, points.at(-1).date).reason, "invalid_volume");
  assert.equal(realizedVolatility(points, points.at(-1).date).reason, null);
  points.at(-1).volume = 100;
  for (const close of [null, undefined, 0, -1, Infinity, NaN]) {
    points.at(-1).close = close;
    const snapshot = calculateMetrics(points, points.at(-1).date);
    assert.equal(snapshot.relativeVolume.value, 1);
    for (const key of ["return1d", "return5d", "return20d", "sma20", "sma50", "volatility20d"]) {
      assert.equal(snapshot[key].value, null);
    }
  }
});

test("genuine zero volumes remain part of the prior baseline", () => {
  const points = history(21);
  for (let i = 0; i < 10; i += 1) points[i].volume = 0;
  points[20].volume = 200;
  assert.equal(relativeVolume(points, points.at(-1).date).value, 4);
});

test("large finite prices do not overflow the moving-average sum", () => {
  const points = history().map((point) => ({ ...point, close: Number.MAX_VALUE }));
  assert.equal(simpleMovingAverage(points, 50, points.at(-1).date).value, Number.MAX_VALUE);
});

test("finite volatility survives a sum of squares that would overflow unscaled arithmetic", () => {
  const points = history(21).map((point, i) => ({ ...point, close: i % 2 ? 1e200 : 1 }));
  const value = realizedVolatility(points, points.at(-1).date).value;
  const expected = 1e200 * Math.sqrt(5 / 19) * Math.sqrt(252);
  assert.ok(Number.isFinite(value));
  assert.ok(Math.abs(value / expected - 1) < 1e-12);
});

test("non-representable returns, volume ratios, and volatility are unavailable rather than Infinity", () => {
  const points = history(21).map((point) => ({ ...point, close: Number.MIN_VALUE, volume: Number.MIN_VALUE }));
  points.at(-1).close = Number.MAX_VALUE;
  points.at(-1).volume = Number.MAX_VALUE;
  const asOf = points.at(-1).date;
  assert.equal(calculateReturn(points, 1, asOf).reason, "non_finite_result");
  assert.equal(relativeVolume(points, asOf).reason, "non_finite_result");
  assert.equal(realizedVolatility(points, asOf).reason, "non_finite_result");
});

test("the engine keeps precision rather than rounding values for display", () => {
  const points = [{ date: "2026-01-01", close: 3 }, { date: "2026-01-02", close: 4 }];
  assert.equal(calculateReturn(points, 1, "2026-01-02").value, 4 / 3 - 1);
});

test("unsupported periods are programming errors, not valid metrics", () => {
  assert.throws(() => calculateReturn(history(), 0, "2026-03-01"), RangeError);
  assert.throws(() => simpleMovingAverage(history(), 5, "2026-03-01"), RangeError);
});

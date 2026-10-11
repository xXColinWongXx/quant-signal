import assert from "node:assert/strict";
import test from "node:test";
import { calculateAnomalies } from "../src/lib/anomalies/index.ts";
import { historicalBaseline } from "../src/lib/anomalies/baselines.ts";
import { getStockPrices } from "../src/lib/market-data/service.ts";
const fixture = () => Array.from({ length: 100 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10), close: 100 + i * 0.2 + Math.sin(i), volume: 100 + i % 10 }));

test("demo source evaluates price rules and leaves both volume rules explicitly unavailable", async () => {
  for (const symbol of ["AAPL", "MSFT"]) {
    const data = await getStockPrices(symbol);
    const result = calculateAnomalies(data.history, data.history.at(-1).date);
    assert.equal(result.evaluatedRules, 2);
    assert.equal(result.rules[1].result.reason, "missing_volume");
    assert.equal(result.rules[2].result.reason, "missing_volume");
    assert.ok(["flagged", "incomplete"].includes(result.status));
  }
  const data = await getStockPrices("NVDA");
  assert.equal(calculateAnomalies(data.history, null).status, "unavailable");
});

test("full volume fixtures can trigger multiple reasons without a composite score", () => {
  const history = fixture();
  history.at(-1).volume = 1000;
  const snapshot = calculateAnomalies(history, history.at(-1).date);
  assert.equal(snapshot.evaluatedRules, 4);
  assert.ok(snapshot.reasons.some((rule) => rule.id === "volumeZScore"));
  assert.ok(snapshot.reasons.some((rule) => rule.id === "relativeVolume"));
  assert.equal("score" in snapshot, false);
});

test("later observations and later duplicates cannot change an earlier result", () => {
  const history = fixture();
  const asOf = history[85].date;
  const expected = calculateAnomalies(history.slice(0, 86), asOf);
  history.push({ ...history[95], close: 999999, volume: 999999 });
  assert.deepEqual(calculateAnomalies(history, asOf), expected);
});

test("unsorted frozen history is accepted without mutation", () => {
  const history = fixture();
  const asOf = history.at(-1).date;
  const expected = calculateAnomalies(history, asOf);
  const reversed = Object.freeze(history.reverse().map(Object.freeze));
  assert.deepEqual(calculateAnomalies(reversed, asOf), expected);
});

test("duplicates, impossible dates, and missing evaluation dates fail explicitly", () => {
  const history = fixture();
  const asOf = history.at(-1).date;
  for (const [input, date, reason] of [
    [[...history, history[0]], asOf, "duplicate_date"],
    [[...history, { date: "2026-02-30", close: 1 }], asOf, "invalid_date"],
    [history.slice(0, -1), asOf, "missing_evaluation_date"],
  ]) {
    const snapshot = calculateAnomalies(input, date);
    assert.equal(snapshot.status, "unavailable");
    assert.ok(snapshot.rules.every((rule) => rule.result.reason === reason));
  }
});

test("price and volume issues stay independent and invalid values are never skipped", () => {
  const history = fixture();
  const asOf = history.at(-1).date;
  history.at(-1).volume = -1;
  let snapshot = calculateAnomalies(history, asOf);
  assert.equal(snapshot.rules[1].result.reason, "invalid_volume");
  assert.equal(snapshot.rules[0].result.reason, null);
  history.at(-1).volume = 100;
  history[50].close = null; // inside the price baselines, outside current short price window
  snapshot = calculateAnomalies(history, asOf);
  assert.equal(snapshot.rules[0].result.reason, "missing_close");
  assert.equal(snapshot.rules[3].result.reason, "missing_close");
  assert.equal(snapshot.rules[1].result.reason, null);
});

test("constant prices/volumes give undefined z-scores, neutral volatility rank, and valid relative volume", () => {
  const history = fixture().map((point) => ({ ...point, close: 100, volume: 100 }));
  const snapshot = calculateAnomalies(history, history.at(-1).date);
  assert.equal(snapshot.rules[0].result.reason, "zero_standard_deviation");
  assert.equal(snapshot.rules[1].result.reason, "zero_standard_deviation");
  assert.equal(snapshot.rules[2].result.value, 1);
  assert.equal(snapshot.rules[3].result.value, 50);
  assert.equal(snapshot.status, "incomplete");
});

test("zero volume baselines never produce infinity or a fabricated zero z-score", () => {
  const history = fixture().map((point) => ({ ...point, volume: 0 }));
  history.at(-1).volume = 100;
  const snapshot = calculateAnomalies(history, history.at(-1).date);
  assert.equal(snapshot.rules[1].result.reason, "zero_standard_deviation");
  assert.equal(snapshot.rules[2].result.reason, "zero_volume_baseline");
});

test("changing today's close changes today's values but never prior rolling values", () => {
  const history = fixture();
  const asOf = history.at(-1).date;
  for (const kind of ["return", "volatility"]) {
    const before = historicalBaseline(history, asOf, 60, kind);
    const changed = history.map((point, i) => i === 99 ? { ...point, close: point.close * 2 } : point);
    const after = historicalBaseline(changed, asOf, 60, kind);
    assert.deepEqual(after.prior, before.prior);
    assert.notEqual(after.current, before.current);
  }
});

test("values outside required windows are ignored but null evaluation dates remain explicit", () => {
  const history = fixture();
  const asOf = history.at(-1).date;
  const expected = calculateAnomalies(history, asOf);
  history[0].close = NaN;
  history[0].volume = NaN;
  assert.deepEqual(calculateAnomalies(history, asOf), expected);
  assert.ok(calculateAnomalies(history, null).rules.every((r) => r.result.reason === "missing_evaluation_date"));
});

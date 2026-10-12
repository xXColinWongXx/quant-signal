import assert from "node:assert/strict";
import test from "node:test";
import { getUnusualActivity } from "../src/lib/unusual-activity/query.ts";
import { calculateAnomalies } from "../src/lib/anomalies/index.ts";
import { calculateMetrics } from "../src/lib/metrics/index.ts";
import { formatActivityValue, unavailableMessage } from "../src/lib/unusual-activity/formatting.ts";

function fixture({ jump = false, volume = true } = {}) {
  const history = Array.from({ length: 100 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10), close: 100 + Math.sin(i) * 0.5, ...(volume ? { volume: 100 + i % 7 } : {}) }));
  if (jump) {
    history.at(-1).close *= 1.2;
    if (volume) history.at(-1).volume = 1000;
  }
  return { currency: "USD", source: "demo", quote: { price: history.at(-1).close, previousClose: history.at(-2).close, asOf: history.at(-1).date }, history };
}

test("qualification and evidence exactly match the anomaly engine for every scanned stock", async () => {
  const data = { AAPL: fixture({ jump: true }), MSFT: fixture() };
  const report = await getUnusualActivity([{ symbol: "AAPL", name: "Apple" }, { symbol: "MSFT", name: "Microsoft" }], async (symbol) => data[symbol]);
  const expected = Object.entries(data).filter(([, prices]) => calculateAnomalies(prices.history, prices.history.at(-1).date).status === "flagged").map(([symbol]) => symbol);
  assert.deepEqual(report.flagged.map((row) => row.symbol), expected);
  assert.ok(report.flagged.some((row) => row.symbol === "AAPL"));
  const apple = report.flagged.find((row) => row.symbol === "AAPL");
  assert.deepEqual(apple.anomalies, calculateAnomalies(data.AAPL.history, data.AAPL.history.at(-1).date));
  assert.deepEqual(apple.metrics, calculateMetrics(data.AAPL.history, data.AAPL.history.at(-1).date));
  assert.ok(apple.anomalies.reasons.some((reason) => reason.id === "volumeZScore"));
  assert.ok(apple.anomalies.reasons.some((reason) => reason.id === "relativeVolume"));
  assert.equal(report.coverage.complete, 2);
});
test("a stock can qualify with partial data while missing volume remains unavailable", async () => {
  const report = await getUnusualActivity([{ symbol: "AAPL", name: "Apple" }], async () => fixture({ jump: true, volume: false }));
  assert.equal(report.flagged.length, 1);
  assert.equal(report.status, "partial");
  assert.equal(report.flagged[0].anomalies.evaluatedRules, 2);
  assert.equal(report.flagged[0].metrics.relativeVolume.reason, "missing_volume");
});
test("successful flags survive another symbol's load failure", async () => {
  const report = await getUnusualActivity([{ symbol: "AAPL", name: "Apple" }, { symbol: "MSFT", name: "Microsoft" }], async (symbol) => {
    if (symbol === "MSFT") throw new Error("offline");
    return fixture({ jump: true });
  });
  assert.equal(report.flagged[0].symbol, "AAPL");
  assert.equal(report.coverage.failed, 1);
  assert.equal(report.status, "partial");
});
test("latest supplied date is selected even for unsorted history without mutating input", async () => {
  const data = fixture({ jump: true });
  const asOf = data.history.at(-1).date;
  const expected = calculateAnomalies(data.history, asOf);
  data.history.reverse();
  const original = structuredClone(data);
  const report = await getUnusualActivity([{ symbol: "AAPL", name: "Apple" }], async () => data);
  assert.equal(report.rows[0].anomalies.asOf, asOf);
  assert.deepEqual(report.rows[0].anomalies, expected);
  assert.deepEqual(data, original);
});
test("invalid history is unavailable rather than a false normal or provider failure", async () => {
  const data = fixture();
  data.history.push(data.history[0]);
  const report = await getUnusualActivity([{ symbol: "AAPL", name: "Apple" }], async () => data);
  assert.equal(report.flagged.length, 0);
  assert.equal(report.coverage.unavailable, 1);
  assert.equal(report.coverage.failed, 0);
  assert.ok(report.rows[0].anomalies.rules.every((rule) => rule.result.reason === "duplicate_date"));
});
test("missing or invalid quotes do not erase valid flags or become zero prices", async () => {
  for (const price of [null, 0, -1, Infinity]) {
    const data = fixture({ jump: true });
    data.quote = price === null ? null : { ...data.quote, price };
    const report = await getUnusualActivity([{ symbol: "AAPL", name: "Apple" }], async () => data);
    assert.equal(report.flagged.length, 1);
    assert.equal(report.flagged[0].price, null);
  }
});
test("fully evaluated no-flags, missing history, and empty universe remain distinct", async () => {
  const data = fixture();
  // Use a genuinely varying, quiet final session so both z-scores are defined.
  data.history.at(-1).close = data.history.at(-2).close;
  data.history.at(-1).volume = 103;
  const report = await getUnusualActivity([{ symbol: "AAPL", name: "Apple" }], async () => data);
  assert.equal(report.coverage.complete, 1);
  assert.equal(report.status, "ready");
  assert.equal(report.flagged.length, 0);
  const absent = await getUnusualActivity([{ symbol: "AAPL", name: "Apple" }], async () => ({ ...data, history: [], quote: null }));
  assert.equal(absent.status, "partial");
  assert.equal(absent.coverage.unavailable, 1);
  assert.equal((await getUnusualActivity([])).status, "ready");
});
test("formatting preserves decimal units, genuine zeros, and explicit unavailable values", () => {
  assert.equal(formatActivityValue(0.05, "return"), "+5.00%");
  assert.equal(formatActivityValue(0.2, "volatility"), "20.00%");
  assert.equal(formatActivityValue(0, "ratio"), "0.00x");
  assert.equal(formatActivityValue(-2.5, "z-score"), "-2.50σ");
  assert.equal(formatActivityValue(null, "price"), "Unavailable");
  assert.equal(formatActivityValue(Infinity, "return"), "Unavailable");
  assert.match(unavailableMessage("missing_volume"), /volume/);
});

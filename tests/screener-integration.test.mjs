import { getStockPrices } from "./fixtures/demo-prices.ts";
import { listStocks } from "./fixtures/demo-catalog.ts";
import assert from "node:assert/strict";
import test from "node:test";
import "./helpers/register-tsx.mjs";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
const { getUnusualActivity } = await import("../src/lib/unusual-activity/query.ts");
import { parseScreenerQuery, screenerUrl } from "../src/lib/screener/filters.ts";
import { screenRows } from "../src/lib/screener/evaluate.ts";
const { default: Page } = await import("../src/app/screener/page.tsx");
const { default: Loading } = await import("../src/app/screener/loading.tsx");
const { default: ErrorState } = await import("../src/app/screener/error.tsx");
const page = async (params) => renderToStaticMarkup(await Page({ searchParams: Promise.resolve(params) }));

test("actual demo catalog supports price filters but preserves missing volume", async () => {
  const report = await getUnusualActivity(listStocks(), getStockPrices);
  const state = parseScreenerQuery({ return1d: "-100", return20d: "-100", volatility: "0", returnZScore: "-100" }).state;
  const result = screenRows(report.rows, state);
  assert.deepEqual(result.matches.map((row) => row.symbol), ["AAPL", "MSFT"]);
  assert.equal(result.counts.unavailable, 10);
  for (const key of ["relVolume", "volumeZScore"]) {
    const filtered = screenRows(report.rows, parseScreenerQuery({ [key]: "0" }).state);
    assert.equal(filtered.matches.length, 0);
    assert.equal(filtered.counts.unavailable, 12);
  }
});
test("URL roundtrip preserves applied results and sort order", async () => {
  const report = await getUnusualActivity(listStocks(), getStockPrices);
  const first = parseScreenerQuery({ return20d: "100", return20dOp: "lt", sort: "return1d", direction: "desc" }).state;
  const restored = parseScreenerQuery(Object.fromEntries(new URL(screenerUrl(first), "https://example.test").searchParams)).state;
  assert.deepEqual(screenRows(report.rows, restored), screenRows(report.rows, first));
});
test("page renders all catalog entries, metric columns, sorting and reset", async () => {
  const html = await page({});
  for (const text of ["Matches (12)", "Relative volume", "Return z-score", "Volume z-score", "Unavailable", "Apply filters", "Reset all", "Daily / end-of-day data"]) assert.ok(html.includes(text), text);
  assert.match(html, /href="\/stocks\/AAPL\?screen="/);
  assert.match(html, /href="\/stocks\/BRK.B\?screen="/);
  assert.match(html, /method="get"/);
  assert.match(html, /href="\/screener\?sort=price&amp;direction=desc#screener-results-heading"/);
});
test("active filters are retained in sort links and reflected in results", async () => {
  const html = await page({ return20d: "-100", return20dOp: "gt" });
  assert.ok(html.includes("Matches (2)"));
  assert.ok(html.includes("Filter active"));
  assert.ok(html.includes("return20d=-100&amp;return20dOp=gt&amp;sort=price"));
  assert.ok(html.includes("10 lack an active filter"));
});
test("missing volume is a coverage warning rather than a fabricated match", async () => {
  const html = await page({ relVolume: "2" });
  assert.ok(html.includes("No matching securities"));
  assert.ok(html.includes("12 securities could not be fully evaluated"));
  assert.ok(html.includes("Unavailable: Relative volume"));
});
test("invalid URL blocks results and exposes corrective feedback", async () => {
  for (const params of [{ return1d: "oops" }, { return1d: ["1", "2"] }, { typo: "2" }]) {
    const html = await page(params);
    assert.ok(html.includes('role="alert"'));
    assert.ok(!html.includes("Matches ("));
    assert.ok(html.includes("Reset all"));
  }
});
test("loading and error states remain distinct from no matches", () => {
  assert.ok(renderToStaticMarkup(createElement(Loading)).includes('role="status"'));
  const html = renderToStaticMarkup(createElement(ErrorState));
  assert.ok(html.includes("This is not a no-match result"));
  assert.ok(html.includes("Try again"));
});
test("volume-capable injected history supports all numeric filters together", async () => {
  const history = Array.from({ length: 100 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10), close: 100 + i * 0.2 + Math.sin(i), volume: 1000 + i * 7 }));
  history.at(-1).volume *= 3;
  const report = await getUnusualActivity([{ symbol: "TEST", name: "Test security" }], async () => ({ currency: "USD", source: "demo", quote: { price: history.at(-1).close, previousClose: history.at(-2).close, asOf: history.at(-1).date }, history }));
  const state = parseScreenerQuery({ return1d: "-100", return20d: "-100", volatility: "0", returnZScore: "-100", relVolume: "2", volumeZScore: "2", aboveSma20: "true", aboveSma50: "true" }).state;
  assert.equal(screenRows(report.rows, state).matches.length, 1);
  assert.equal(screenRows(report.rows, { ...state, numeric: { ...state.numeric, volumeZScore: { value: 0, operator: "lt" } } }).matches.length, 0);
});

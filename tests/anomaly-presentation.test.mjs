import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks, createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import "./helpers/register-tsx.mjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { classifyAnomalies } from "../src/lib/anomalies/index.ts";

// Keep the route render isolated from auth/database actions. The actual activity,
// chart, metrics, and page components are rendered with local market fixtures.
const require = createRequire(import.meta.url);
const navigationUrl = pathToFileURL(require.resolve("next/navigation")).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/navigation") return nextResolve(navigationUrl, context);
    if (specifier === "@/components/watchlists/add-to-watchlist") return {
      url: "data:text/javascript,export function AddToWatchlist(){return null}", shortCircuit: true,
    };
    return nextResolve(specifier, context);
  },
});
const { ActivityDashboard } = await import("../src/components/unusual-activity/dashboard.tsx");
const { StockAnomalies } = await import("../src/components/stock-anomalies.tsx");
const { default: StockPage } = await import("../src/app/stocks/[symbol]/page.tsx");
const value = (value) => ({ value, reason: null });
const missing = { value: null, reason: "missing_volume" };
const snapshot = (overrides = {}, config = {}) => classifyAnomalies({
  returnZScore: value(-4), volumeZScore: missing,
  relativeVolume: missing, volatilityPercentile: value(50), ...overrides,
}, "2026-01-30", config);
const render = (component, props) => renderToStaticMarkup(createElement(component, props));
function before(html, first, second) {
  assert.ok(html.includes(first), first);
  assert.ok(html.includes(second), second);
  assert.ok(html.indexOf(first) < html.indexOf(second), first + " should precede " + second);
}

test("Market highlights and comparison rows retain engine explanations and partial coverage", () => {
  const anomalies = snapshot({}, { returnZThreshold: 3 });
  const original = structuredClone(anomalies);
  const html = render(ActivityDashboard, { rows: [{
    symbol: "TEST", name: "Test security", currency: "USD", price: 100,
    anomalies, metrics: { return1d: value(-0.04), return20d: value(0.1),
      relativeVolume: missing, volatility20d: value(0.2) },
  }] });
  const card = html.slice(html.indexOf("<article"));
  before(card, "Test security", "<table");
  before(card, "Large Price Move", "<table");
  assert.match(html, /<table/);
  assert.match(html, /Absolute value of -4.00 σ ≥ 3 σ/);
  assert.match(html, /60 prior daily returns/);
  assert.match(html, /2 of 4 rules evaluated/);
  assert.match(html, /Unavailable checks \(2\)/);
  assert.match(html, /href="\/stocks\/TEST"/);
  assert.deepEqual(anomalies, original);
});

test("stock context reuses prominent reasons and keeps complete rule evidence", () => {
  const anomalies = snapshot({ volumeZScore: value(4), relativeVolume: value(3) });
  const html = render(StockAnomalies, { snapshot: anomalies });
  before(html, "Why flagged", "<dl");
  for (const reason of anomalies.reasons) assert.ok(html.includes(reason.label));
  assert.match(html, /4 of 4 rules evaluated/);
  assert.match(html, /Condition not met/);
  assert.match(html, /Baselines exclude the evaluation session/);
});

test("quiet, incomplete, and unavailable assessments never claim to be flagged", () => {
  const quiet = snapshot({ returnZScore: value(0), volumeZScore: value(0), relativeVolume: value(1) });
  const incomplete = snapshot({ returnZScore: value(0) });
  const unavailable = classifyAnomalies(Object.fromEntries(
    ["returnZScore", "volumeZScore", "relativeVolume", "volatilityPercentile"]
      .map((key) => [key, { value: null, reason: "insufficient_history" }]),
  ), null);
  for (const [state, message] of [
    [quiet, "No configured conditions met"],
    [incomplete, "Assessment is incomplete"],
    [unavailable, "Not enough valid data"],
  ]) {
    const html = render(StockAnomalies, { snapshot: state });
    assert.ok(html.includes(message));
    assert.ok(!html.includes("Why flagged"));
    assert.ok(!html.includes("bg-amber"));
  }
});

test("stock route groups chart and metrics beside evidence with diagnostics last", async () => {
  const html = renderToStaticMarkup(await StockPage({ params: Promise.resolve({ symbol: "AAPL" }), searchParams: Promise.resolve({}) }));
  before(html, 'aria-label="Price quote"', "Price history");
  before(html, "Price history", 'id="activity-evidence-title"');
  assert.match(html, /class="analysis-primary"/);
  before(html, "Quantitative context", 'id="activity-evidence-title"');
  before(html, "Quantitative context", "Historical activity context");
  assert.equal(html.split('id="anomalies-heading"').length - 1, 1);
});


test("adjacent evidence distinguishes unavailable assessment from quiet activity", async () => {
  const { ActivityEvidence } = await import("../src/components/market/activity-evidence.tsx");
  const unavailable = classifyAnomalies(Object.fromEntries(
    ["returnZScore", "volumeZScore", "relativeVolume", "volatilityPercentile"]
      .map(key => [key, { value: null, reason: "insufficient_history" }]),
  ), null);
  const html = render(ActivityEvidence, { snapshot: unavailable });
  assert.match(html, /Incomplete picture/);
  assert.match(html, /could not be completed/);
  assert.ok(!html.includes("Within tested ranges"));
  assert.ok(!html.includes("evidence-triggered"));
});

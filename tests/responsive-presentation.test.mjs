import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import "./helpers/register-tsx.mjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseScreenerQuery } from "../src/lib/screener/filters.ts";
import { calculateMetrics } from "../src/lib/metrics/index.ts";
import { calculateAnomalies } from "../src/lib/anomalies/index.ts";

// Table presentation does not need to invoke authenticated mutation actions.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "./mutation-form" && context.parentURL?.endsWith("/stock-table.tsx")) {
      return { url: "data:text/javascript,export function MutationForm(){return null}", shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const { ScreenerFilterForm } = await import("../src/components/screener/filter-form.tsx");
const { ScreenerResultsTable } = await import("../src/components/screener/results-table.tsx");
const { WatchlistStockTable } = await import("../src/components/watchlists/stock-table.tsx");
const { PriceChart } = await import("../src/components/price-chart.tsx");
const render = (component, props) => renderToStaticMarkup(createElement(component, props));
const history = Array.from({ length: 70 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
  close: 100 + i + Math.sin(i),
}));
const row = {
  symbol: "TEST", name: "A long company name that must wrap inside its column", currency: "USD",
  price: history.at(-1).close, priceAsOf: history.at(-1).date,
  metrics: calculateMetrics(history, history.at(-1).date),
  anomalies: calculateAnomalies(history, history.at(-1).date),
};

test("responsive filter controls retain every input, URL values, and reset navigation", () => {
  const params = { return20d: "10", return20dOp: "lt", aboveSma20: "true" };
  const html = render(ScreenerFilterForm, { params, state: parseScreenerQuery(params).state, errors: [] });
  assert.match(html, /method="get"/);
  assert.equal((html.match(/class="condition-inputs"/g) ?? []).length, 6, "each numeric condition pairs comparison and threshold in one responsive row");
  assert.equal((html.match(/inputMode="decimal"/g) ?? []).length, 2);
  for (const key of ["return1d", "return20d", "relVolume", "volatility", "returnZScore", "volumeZScore", "aboveSma20", "aboveSma50"]) {
    assert.ok(html.includes('name="' + key + '"'));
  }
  assert.match(html, /value="lt" selected/);
  assert.match(html, /value="10"/);
  assert.match(html, /href="\/screener"/);
  assert.match(html, /min-h-11/);
});

test("wide tables retain all metrics with keyboard scroll regions and pinned security cells", () => {
  const state = parseScreenerQuery({ return20d: "10" }).state;
  for (const [component, props, label] of [
    [ScreenerResultsTable, { rows: [row], state }, "Screener results"],
    [WatchlistStockTable, { id: "list", name: "My list", rows: [row] }, "My list stocks"],
  ]) {
    const html = render(component, props);
    assert.ok(html.includes('aria-label="' + label + '"'));
    assert.match(html, /aria-describedby="[^"]+"/);
    assert.match(html, /tabindex="0"/);
    assert.match(html, /Scroll horizontally/);
    assert.match(html, /sticky left-0/);
    assert.match(html, /break-words/);
    for (const text of ["TEST", row.name, "1D return", "20D return", "Relative volume", "20D volatility", "Unavailable"]) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(html.includes(label === "Screener results" ? 'href="/stocks/TEST?screen=return20d%3D10"' : 'href="/stocks/TEST"'));
  }
  const screener = render(ScreenerResultsTable, { rows: [row], state });
  assert.match(screener, /return20d=10/);
  assert.match(screener, /Volume z-score/);
  assert.match(screener, /Price vs. SMA50/);
});

test("chart provides mobile text labels and preserves desktop axes, controls, and price data", () => {
  const html = render(PriceChart, { history, symbol: "TEST" });
  assert.match(html, /chart-stage/);
  assert.match(html, /role="group"/);
  assert.match(html, /Use left and right arrows/);
  assert.ok(!html.includes('type="range"'));
  for (const text of ["1M", "3M", "1Y", "View price data", history.at(-1).date, history.at(-1).close.toFixed(2)]) {
    assert.ok(html.includes(text), text);
  }
  assert.match(html, /tabindex="0" role="region" aria-label="TEST price observations"/);
});

test("responsive chart keeps missing and insufficient history explicit", () => {
  const missing = history.map((point, index) => index === history.length - 3 ? { ...point, close: null } : point);
  const html = render(PriceChart, { history: missing, symbol: "TEST" });
  assert.match(html, /Some closes are missing/);
  assert.ok(!html.includes("<polyline"));
  const empty = render(PriceChart, { history: [], symbol: "TEST" });
  assert.match(empty, /Not enough price history/);
  assert.ok(!empty.includes("<svg"));
});


test("grouped research controls expose errors even when valid filters are active", () => {
  const params = { return20d: "10", volatility: "-1" };
  const parsed = parseScreenerQuery(params);
  const html = render(ScreenerFilterForm, { params, ...parsed });
  assert.match(html, /<details[^>]*open=""/);
  assert.match(html, /role="alert"/);
  for (const group of ["Performance", "Activity &amp; variability", "Trend"]) assert.ok(html.includes(group));
  assert.match(html, /name="return20d"[^>]*value="10"/);
});

test("watchlist row actions remain explicitly named and secondary to monitored values", () => {
  const html = render(WatchlistStockTable, { id: "list", name: "Research", rows: [row] });
  assert.match(html, /<details class="row-actions"><summary aria-label="Actions for TEST">Actions/);
  assert.ok(html.indexOf('href="/stocks/TEST"') < html.indexOf('aria-label="Actions for TEST"'));
});

import assert from "node:assert/strict";
import test from "node:test";
import "./helpers/register-tsx.mjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getUnusualActivity } from "../src/lib/unusual-activity/query.ts";
import { classifyAnomalies } from "../src/lib/anomalies/index.ts";

const { ActivityDashboard } = await import("../src/components/unusual-activity/dashboard.tsx");
const { ActivityReasons } = await import("../src/components/unusual-activity/reasons.tsx");

test("populated cards render context, stock links, engine reasons, and unavailable volume", async () => {
  const history = Array.from({ length: 100 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10), close: 100 + Math.sin(i) }));
  history.at(-1).close *= 1.2;
  const report = await getUnusualActivity([{ symbol: "AAPL", name: "Apple Inc." }], async () => ({ currency: "USD", source: "demo", quote: { price: history.at(-1).close, previousClose: history.at(-2).close, asOf: history.at(-1).date }, history }));
  const html = renderToStaticMarkup(createElement(ActivityDashboard, { rows: report.flagged }));
  for (const text of ["Apple Inc.", "1D return", "20D return", "Relative volume", "Return z-score", "Volume z-score", "annualized", "Why flagged", "Unavailable", "Sort results", "Large Price Move"]) assert.ok(html.includes(text), text);
  assert.match(html, /href="\/stocks\/AAPL"/);
  assert.ok(html.includes("2 of 4 rules evaluated"));
});
test("reason UI reflects engine configuration rather than hard-coded thresholds", () => {
  const value = (value) => ({ value, reason: null });
  const anomalies = classifyAnomalies({ returnZScore: value(-5), volumeZScore: value(0), relativeVolume: value(1), volatilityPercentile: value(50) }, "2026-01-01", { returnZThreshold: 4, returnLookback: 30 });
  const html = renderToStaticMarkup(createElement(ActivityReasons, { anomalies }));
  assert.ok(html.includes("Absolute value of -5.00 σ ≥ 4 σ"));
  assert.ok(html.includes("30 prior daily returns"));
  assert.ok(!html.includes("Elevated Volume"));
});

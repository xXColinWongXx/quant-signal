import assert from "node:assert/strict";
import test from "node:test";
import { concepts, conceptIds } from "../src/lib/education/concepts.ts";
import { lessons } from "../src/lib/education/lessons.ts";
import { interpretValue, interpretRuleBrief, interpretRule, interpretTrend, stockExplanation } from "../src/lib/education/interpretation.ts";
import { classifyAnomalies } from "../src/lib/anomalies/index.ts";
import { calculateMetrics } from "../src/lib/metrics/index.ts";
import "./helpers/register-tsx.mjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
const { MetricHelp } = await import("../src/components/education/metric-help.tsx");
const { default: Learn } = await import("../src/app/learn/page.tsx");
const { default: Glossary } = await import("../src/app/learn/glossary/page.tsx");
const value = value => ({ value, reason: null });
const missing = { value: null, reason: "insufficient_history" };
const base = { returnZScore: value(0), volumeZScore: value(0), relativeVolume: value(1), volatilityPercentile: value(50) };
const date = "2026-01-30";
const metrics = { ...calculateMetrics([], null), asOf: date, return1d: value(-0.0276), relativeVolume: value(1.17), sma20: value(100), sma50: value(110), volatility20d: value(0.2) };
test("returns retain decimal units, sign and zero; ratios are not percentages", () => {
  assert.match(interpretValue("return1d", -0.0276), /fell 2.76%/);
  assert.match(interpretValue("return20d", 0.12), /rose 12.00% over 20/);
  assert.match(interpretValue("return5d", 0), /unchanged over 5/);
  assert.match(interpretValue("relativeVolume", 2.3), /2.30 times/);
  assert.match(interpretValue("relativeVolume", 0), /0.00 times/);
  assert.match(interpretValue("volatility20d", 0.3), /30.00% on an annualized scale/);
  for (const value of [null, NaN, Infinity]) assert.match(interpretValue("returnZScore", value), /unavailable/);
});
test("negative z-score describes distance from mean, without inventing direction or probability", () => {
  assert.match(interpretValue("returnZScore", -2.9), /2.90 standard deviations below/);
  assert.doesNotMatch(interpretValue("returnZScore", -2.9), /fell|negative price|95%/);
  assert.match(interpretValue("volumeZScore", 2), /2.00 standard deviations above/);
  assert.match(interpretValue("volatilityPercentile", 80), /rank of 80.0 out of 100/);
});
test("rule language respects exact thresholds, custom baselines and incomplete coverage", () => {
  for (const [z, threshold, triggered] of [[2, 2, true], [1.99999, 2, false], [-2.9, 3, false], [-3, 3, true]]) {
    const snapshot = classifyAnomalies({ ...base, returnZScore: value(z) }, date, { returnZThreshold: threshold, returnLookback: 30 });
    const text = interpretRule(snapshot.rules[0]);
    assert.ok(text.includes(triggered ? "This meets" : "This does not meet"));
    assert.match(text, /30 prior daily returns/);
    assert.ok(text.includes(`≥ ${threshold}`));
  }
  const partial = classifyAnomalies({ ...base, returnZScore: value(-2.9), volumeZScore: missing }, date);
  const sections = stockExplanation(metrics, partial, { price: 105, asOf: date });
  assert.match(sections[1].text, /Large Price Move/);
  assert.match(sections.at(-1).text, /Only 3 of 4/);
  assert.match(interpretRule(partial.rules[1]), /unavailable/);
});
test("summaries distinguish quiet, incomplete, unavailable and mismatched sessions", () => {
  const quiet = classifyAnomalies(base, date);
  assert.match(stockExplanation(metrics, quiet, null)[1].text, /All configured checks/);
  const partial = classifyAnomalies({ ...base, volumeZScore: missing }, date);
  assert.match(stockExplanation(metrics, partial, null)[1].text, /assessment is incomplete/);
  const unavailable = classifyAnomalies(Object.fromEntries(Object.keys(base).map(key => [key, missing])), null);
  assert.match(stockExplanation(metrics, unavailable, null)[1].text, /no matching session/);
  assert.match(stockExplanation(metrics, quiet, { price: 105, asOf: "2026-01-29" })[4].text, /comparison is unavailable/);
});
test("SMA comparisons handle equality, missing values and both directions", () => {
  assert.match(interpretTrend(100, 100, 20), /equal to/);
  assert.match(interpretTrend(101, 100, 20), /above/);
  assert.match(interpretTrend(99, 100, 50), /below/);
  assert.match(interpretTrend(null, 100, 50), /unavailable/);
  assert.match(interpretTrend(Infinity, 100, 20), /unavailable/);
});
test("all lessons and contextual glossary links resolve to complete canonical entries", () => {
  assert.equal(lessons.length, 9);
  const glossary = renderToStaticMarkup(createElement(Glossary));
  for (const id of conceptIds) {
    for (const field of ["name", "short", "plain", "interpretation", "purpose", "caveat"]) assert.ok(concepts[id][field]);
    assert.ok(glossary.includes(`id="${id}"`));
    const help = renderToStaticMarkup(createElement(MetricHelp, { id, value: null }));
    assert.match(help, /<details class="metric-help"><summary>/);
    assert.ok(help.includes(`/learn/glossary#${id}`));
    assert.doesNotMatch(help, /<details[^>]* open/);
    assert.match(help, /is unavailable/);
  }
  const learn = renderToStaticMarkup(createElement(Learn));
  for (const lesson of lessons) {
    assert.ok(learn.includes(`id="${lesson.id}"`));
    for (const id of lesson.concepts) assert.ok(concepts[id]);
  }
});


test("small nonzero returns retain direction without claiming a zero move", () => {
  assert.match(interpretValue("return1d", -0.000001), /fell less than 0.01%/);
  assert.match(interpretValue("return1d", 0.000001), /rose less than 0.01%/);
  assert.match(interpretValue("return1d", 0), /unchanged/);
});

test("immediate rule interpretation respects configured flags without methodology", () => {
  const snapshot = classifyAnomalies({ ...base, returnZScore: value(-2.9) }, date, { returnZThreshold: 3 });
  assert.match(interpretRuleBrief(snapshot.rules[0]), /did not meet/);
  assert.doesNotMatch(interpretRuleBrief(snapshot.rules[0]), /Baseline:|≥/);
  const flagged = classifyAnomalies({ ...base, returnZScore: value(-2.9) }, date);
  assert.match(interpretRuleBrief(flagged.rules[0]), /flagged this activity/);
  assert.match(stockExplanation(metrics, flagged, null, "KO")[0].text, /KO’s closing price fell/);
});

test("metric help separates calculation details and interprets SMA with aligned price", () => {
  const html = renderToStaticMarkup(createElement(MetricHelp, { id: "sma20", value: 100, price: 105 }));
  assert.match(html, /current close is above/);
  assert.match(html, /<details[^>]*><summary[^>]*>How it is calculated<\/summary>/);
  assert.doesNotMatch(html, /<details[^>]* open/);
  const missing = renderToStaticMarkup(createElement(MetricHelp, { id: "sma20", value: 100, price: null }));
  assert.match(missing, /comparison is unavailable/);
});

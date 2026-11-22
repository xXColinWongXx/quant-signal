import assert from "node:assert/strict";
import test from "node:test";
import "./helpers/register-tsx.mjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
const { MarketDataNotice } = await import("../src/components/market-data-notice.tsx");
test("outdated history does not claim a failed refresh unless one is recorded", () => {
  const freshness = { status: "stale", latestSession: "2026-10-13", lastSuccess: "2026-10-16T01:25:00Z", refreshFailed: false };
  const render = value => renderToStaticMarkup(createElement(MarketDataNotice, { freshness: value }));
  assert.match(render(freshness), /Refresh needs attention/);
  assert.ok(!render(freshness).includes("update failed"));
  assert.match(render({ ...freshness, refreshFailed: true }), /latest update failed/);
  assert.match(render({ ...freshness, status: "unavailable" }), /Price history is not available/);
});
const { FreshnessSummary } = await import('../src/components/market/freshness-summary.tsx');
test('shared summary shows mixed sessions and separates no attempt from failed refresh',()=>{
 const rows=[{freshness:{status:'stale',latestSession:'2026-11-06',lastAttempt:null,lastSuccess:null}},{freshness:{status:'stale',latestSession:'2026-11-20',lastAttempt:'2026-11-21T07:23:00Z',lastSuccess:null,refreshFailed:true}}];
 const html=renderToStaticMarkup(createElement(FreshnessSummary,{rows}));
 assert.match(html,/Nov 6/);assert.match(html,/Nov 20/);assert.match(html,/1 failed refreshes/);assert.match(html,/without a recorded refresh attempt/);assert.match(html,/not today/);
});
test('healthy summary is quiet and never promises a live quote',()=>{
 const rows=[{freshness:{status:'current',latestSession:'2026-11-20',lastAttempt:'2026-11-21T07:23:00Z',lastSuccess:'2026-11-21T07:30:00Z'}}];
 const html=renderToStaticMarkup(createElement(FreshnessSummary,{rows}));assert.match(html,/within the freshness window/);assert.doesNotMatch(html,/text-amber|failed refreshes|today’s market/);
});
test('empty universe does not claim healthy refreshes',()=>{
 const html=renderToStaticMarkup(createElement(FreshnessSummary,{rows:[]}));assert.match(html,/No stored freshness records/);assert.doesNotMatch(html,/within the freshness window/);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import './helpers/register-tsx.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const { DeviationRail, VolumeRail, PercentileRail, BriefPricePreview } = await import('../src/components/market/evidence-visuals.tsx');
const { BriefFocus } = await import('../src/components/market/brief-focus.tsx');
const render = (component, props) => renderToStaticMarkup(createElement(component, props));

test('deviation rail retains signed exact values and labels distance, never probability', () => {
  const html = render(DeviationRail, { before: -1.94, after: .5 });
  assert.match(html, /-1.94σ/); assert.match(html, /0.50σ/);
  assert.match(html, /Not a probability/); assert.match(html, /prior mean/);
  assert.match(html, /class="rail-previous"/); assert.match(html, /class="rail-current"/);
  assert.match(html, /href="\/learn\/glossary#returnZScore"/);
});
test('deviation rail expands for outliers without silently clipping or fabricating a prior value', () => {
  const html = render(DeviationRail, { before: null, after: -12.3 });
  assert.match(html, /minus 13 to plus 13/); assert.match(html, /previous Unavailable/);
  assert.doesNotMatch(html, /class="rail-previous"/);
  assert.doesNotMatch(html, /NaN|Infinity/);
  assert.match(render(DeviationRail, { before: 0, after: null }), /unavailable/);
  assert.match(render(DeviationRail, { after: Infinity }), /unavailable/);
});
test('relative volume preserves zero and supports values above the default scale', () => {
  const zero = render(VolumeRail, { value: 0 });
  assert.match(zero, /0.00x/); assert.match(zero, /width="0"/);
  const high = render(VolumeRail, { value: 7.2 });
  assert.match(high, /Scale zero to 8 times/); assert.match(high, /prior 20-session average/);
  for (const value of [null, undefined, NaN, -1]) assert.match(render(VolumeRail, { value }), /unavailable/);
});
test('percentile rail uses a real bounded scale and rejects missing or invalid values', () => {
  for (const value of [0, 50, 100]) assert.match(render(PercentileRail, { value }), /Historical volatility percentile/);
  for (const value of [null, -1, 101]) assert.match(render(PercentileRail, { value }), /unavailable/);
});
test('price preview marks the actual comparison date, preserving flat history and exact closes', () => {
  const history = [{ date:'2026-11-18', close:100 }, { date:'2026-11-19', close:100 }, { date:'2026-11-20', close:100 }];
  const html = render(BriefPricePreview, { history, symbol:'A', previousSession:'2026-11-19' });
  assert.match(html, /2026-11-19: \$100.00/); assert.match(html, /Independent price scale/);
  assert.match(html, /class="rail-previous"/); assert.doesNotMatch(html, /NaN|Infinity/);
  const missing = render(BriefPricePreview, { history, symbol:'A', previousSession:'2026-11-17' });
  assert.match(missing, /Previous comparison unavailable/); assert.doesNotMatch(missing, /class="rail-previous"/);
});
test('price preview never connects across missing values or invents observations', () => {
  for (const history of [[], [{date:'2026-11-20',close:1}], [{date:'2026-11-19',close:null},{date:'2026-11-20',close:2}], [{date:'bad',close:1},{date:'2026-11-20',close:2}]]) {
    assert.match(render(BriefPricePreview, { history, symbol:'A', previousSession:null }), /Price preview unavailable/);
  }
});
test('editorial lead preserves priority, supporting links and explicit missing evidence', () => {
  const brief = { session:'2026-11-20', previousSession:'2026-11-19', changes:{returnZScore:[],relativeVolume:[],volatilityPercentile:[],return20d:[]}, entries:['A','B','C'].map(symbol=>({symbol,name:symbol,transition:'new',added:['Elevated Volume'],removed:[],currentReasons:['Elevated Volume'],previousReasons:[]})) };
  const html = render(BriefFocus, { brief, rows:[] });
  assert.equal((html.match(/brief-feature brief-lead/g)||[]).length,1);
  assert.equal((html.match(/brief-feature brief-support/g)||[]).length,2);
  assert.ok(html.indexOf('Analyze A') < html.indexOf('Analyze B'));
  assert.match(html,/Analyze C/); assert.match(html,/Relative volume unavailable/);
  assert.match(html,/Return deviation unavailable/); assert.doesNotMatch(html,/0.00x/);
});

const { BriefComparisons } = await import('../src/components/market/brief-comparisons.tsx');
const { FreshnessSummary } = await import('../src/components/market/freshness-summary.tsx');
test('selected stocks share display domains while preserving exact observations', () => {
 const html = render(BriefComparisons, { entries: [
  {symbol:'A',before:-5.2,after:1,relativeVolume:4.2},
  {symbol:'B',before:null,after:-.4,relativeVolume:0},
 ] });
 assert.equal((html.match(/minus 6 to plus 6/g)||[]).length,2);
 assert.equal((html.match(/Scale zero to 5 times/g)||[]).length,2);
 assert.match(html,/-5.20σ/); assert.match(html,/0.00x/);
 assert.match(html,/previous Unavailable/);
 assert.match(html,/href="\/learn\/glossary#relativeVolume"/);
});
test('compact freshness suppresses only an already displayed identical session', () => {
 const row = {freshness:{latestSession:'2026-11-20',status:'fresh',lastAttempt:'2026-11-21',refreshFailed:false}};
 const compact = render(FreshnessSummary,{rows:[row],compact:true,contextSession:'2026-11-20'});
 assert.doesNotMatch(compact,/Latest stored session/);
 assert.match(compact,/Daily \/ EOD/);
 const mixed = render(FreshnessSummary,{rows:[row,{freshness:{...row.freshness,latestSession:'2026-11-19'}}],compact:true,contextSession:'2026-11-20'});
 assert.match(mixed,/Latest stored sessions/);
 const stale = render(FreshnessSummary,{rows:[{freshness:{...row.freshness,status:'stale'}}],compact:true,contextSession:'2026-11-20'});
 assert.match(stale,/1 stale histories/); assert.match(stale,/not today/);
});

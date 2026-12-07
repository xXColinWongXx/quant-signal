import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyAnomalies } from '../src/lib/anomalies/index.ts';
import { calculateMetrics } from '../src/lib/metrics/index.ts';
import { defaultExploration, exploreRows, readExploration, explorationHref, marketReturnHref } from '../src/lib/unusual-activity/exploration.ts';
import { prioritizeBrief } from '../src/lib/daily-brief/prioritize.ts';
import './helpers/register-tsx.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const { MarketExploration, ResearchLink, SessionLink } = await import('../src/components/market/exploration.tsx');
const { ActivityDashboard } = await import('../src/components/unusual-activity/dashboard.tsx');
const { ReturnField } = await import('../src/components/market/return-field.tsx');
const { ConditionExplorer } = await import('../src/components/market/condition-explorer.tsx');
const date = '2026-11-27';
const value = value => ({ value, reason: value === null ? 'insufficient_history' : null });
function row(symbol, daily, z = 0, asOf = date) {
  const metrics = calculateMetrics([], asOf); metrics.return1d = value(daily);
  return { symbol, name: symbol, currency:'USD', price:100, priceAsOf:asOf, failed:false, metrics,
    anomalies: classifyAnomalies({returnZScore:value(z),volumeZScore:value(0),relativeVolume:value(1),volatilityPercentile:value(50)},asOf) };
}
const entry = (symbol, transition) => ({symbol,name:symbol,transition,added:[],removed:[],currentReasons:[],previousReasons:[],unavailable:transition==='unavailable'?'Incomplete checks':null});
const brief = {session:date,previousSession:'2026-11-25',entries:[entry('UP','new'),entry('DOWN','cleared'),entry('FLAT','normal'),entry('MISSING','unavailable')], counts:{new:1,persistent:0,cleared:1,normal:1,unavailable:1},changes:{returnZScore:[],relativeVolume:[],volatilityPercentile:[],return20d:[]},stale:0};
const rows = [row('UP',.03,3),row('DOWN',-.01),row('FLAT',0),row('MISSING',null),row('OLD',.5,8,'2026-11-25'),{...row('FAIL',.5,8),failed:true}];
const filter = filter => exploreRows(rows,brief,date,{...defaultExploration,filter}).map(row=>row.symbol);
test('linked cohorts keep signs, zero, missing, failed and older sessions distinct',()=>{
 assert.deepEqual(filter('advancing'),['UP']); assert.deepEqual(filter('declining'),['DOWN']); assert.deepEqual(filter('unchanged'),['FLAT']);
 assert.deepEqual(filter('unavailable'),['MISSING','OLD','FAIL']); assert.deepEqual(filter('flagged'),['UP']); assert.deepEqual(filter('returnZScore'),['UP']);
 assert.deepEqual(filter('cleared'),['DOWN']); assert.deepEqual(filter('normal'),['FLAT']); assert.deepEqual(filter('comparisonUnavailable'),['MISSING']);
 assert.equal(filter('all').length,6); assert.deepEqual(exploreRows(rows,brief,date,{...defaultExploration,filter:'all',symbol:'OLD'}).map(row=>row.symbol),['OLD']);
 assert.deepEqual(exploreRows(rows,undefined,null,defaultExploration),[]);
});
test('URL state round-trips and rejects arbitrary filters, symbols and redirects',()=>{
 const state={filter:'cleared',sort:'symbol',expanded:true,symbol:'BRK.B'};
 const href=explorationHref(date,state); assert.deepEqual(readExploration(new URLSearchParams(href.split('?')[1])),state);
 assert.equal(marketReturnHref('view=cleared&sort=symbol&returnTo=https://evil.example',date),`/market?view=cleared&sort=symbol&date=${date}#market-results`);
 assert.deepEqual(readExploration(new URLSearchParams('view=__proto__&sort=nope&rows=99&symbol=<script>')),defaultExploration);
 assert.equal(explorationHref(null,defaultExploration),'/market');
});
test('filtered results render cleared evidence and empty states without requiring current flags',()=>{
 const render = state => renderToStaticMarkup(createElement(MarketExploration,{date,initial:state},createElement(ActivityDashboard,{rows,brief,explorationSession:date,showHighlights:false})));
 const cleared=render({...defaultExploration,filter:'cleared'});
 assert.match(cleared,/1 of 6 tracked securities/); assert.match(cleared,/No conditions met/); assert.match(cleared,/Present|Previously/); assert.match(cleared,/market=view%3Dcleared/); assert.doesNotMatch(cleared,/href="\/stocks\/UP/);
 const empty=render({...defaultExploration,filter:'relativeVolume'}); assert.match(empty,/No securities match this selection/); assert.match(empty,/Reset exploration/);
});
test('stock and session links carry validated exploration without changing unrelated identities',()=>{
 const state={...defaultExploration,filter:'declining',sort:'symbol',expanded:true};
 const html=renderToStaticMarkup(createElement(MarketExploration,{date,initial:state},createElement('div',null,createElement(ResearchLink,{href:'/stocks/UP'},'UP'),createElement(SessionLink,{href:'/market?date=2026-11-25'},'Previous'))));
 assert.match(html,/date=2026-11-27&amp;market=view%3Ddeclining%26sort%3Dsymbol%26rows%3Dall/);
 assert.match(html,/href="\/market\?view=declining&amp;sort=symbol&amp;rows=all&amp;date=2026-11-25"/);
 assert.match(renderToStaticMarkup(createElement(ResearchLink,{href:'/stocks/UP'},'UP')),/href="\/stocks\/UP"/);
});
test('return field exposes exact signed observations and one keyboard entry point',()=>{
 const html=renderToStaticMarkup(createElement(ReturnField,{marks:[{symbol:'DOWN',value:-.01,flagged:false},{symbol:'UP',value:.03,flagged:true}]}));
 assert.match(html,/aria-label="DOWN -1.00%"/);assert.match(html,/aria-label="UP \+3.00%, flagged"/);
 assert.equal((html.match(/tabindex="0"/g)||[]).length,1); assert.doesNotMatch(html,/role="img"/);
});
test('condition explorer preserves historical dates for exactly representable Screener conditions',()=>{
 const latest=renderToStaticMarkup(createElement(ConditionExplorer,{rows,brief,session:date,historical:false}));
 assert.match(latest,/screener\?relVolume=2/);assert.match(latest,/screener\?volumeZScore=2/);assert.doesNotMatch(latest,/screener\?returnZScore|screener\?volatility/);
 const historical=renderToStaticMarkup(createElement(ConditionExplorer,{rows,brief,session:date,historical:true})); assert.match(historical,/href="\/screener\?relVolume=2&amp;date=2026-11-27"/);assert.match(historical,/href="\/screener\?volumeZScore=2&amp;date=2026-11-27"/);assert.match(historical,/not approximated/);
});
test('large persistent deviations lead while a distinct session transition remains discoverable',()=>{
 const b={...brief,entries:[entry('EXTREME','persistent'),entry('SECOND','persistent'),entry('THIRD','persistent'),entry('NEW','new')]};
 const r=[row('EXTREME',.1,9),row('SECOND',.08,8),row('THIRD',.07,7),row('NEW',.02,2)];
 const copy=structuredClone({b,r}); assert.deepEqual(prioritizeBrief(b,3,r).map(item=>item.entry.symbol),['EXTREME','SECOND','NEW']); assert.deepEqual({b,r},copy);
 assert.deepEqual(prioritizeBrief(b,1,r).map(item=>item.entry.symbol),['EXTREME']);
});

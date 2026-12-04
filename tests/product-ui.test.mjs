import assert from 'node:assert/strict';
import test from 'node:test';
import './helpers/register-tsx.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { sessionReturns, universeBreadth } from '../src/lib/unusual-activity/breadth.ts';
const { ActivityBadges, MetricValue, PercentileScale } = await import('../src/components/market/presentation.tsx');
const render = (component, props) => renderToStaticMarkup(createElement(component, props));
test('breadth counts only finite latest-session returns without mutating rows', () => {
 const row = (value, date='2026-10-20', failed=false) => ({ failed, metrics:{asOf:date,return1d:{value}} });
 const rows=[row(.1),row(-.1),row(0),row(null),row(.5,'2026-10-19'),row(.1,'2026-10-20',true),row(Infinity)];
 const before=structuredClone(rows);
 assert.deepEqual(universeBreadth(rows),{session:'2026-10-20',advancing:1,declining:1,unchanged:1,unavailable:4});
 assert.deepEqual(rows,before);
 assert.equal(universeBreadth([]).session,null);
});
test('shared presentation retains units, signs and explicit unknown activity', () => {
 assert.match(render(MetricValue,{value:-.01,format:'return'}),/-1.00%/);
 assert.match(render(MetricValue,{value:null,format:'ratio'}),/Unavailable/);
 assert.match(render(ActivityBadges,{}),/Activity unavailable/);
 assert.match(render(ActivityBadges,{snapshot:{status:'incomplete'}}),/Partial activity assessment/);
 assert.match(render(PercentileScale,{value:75}),/value="75"/);
 assert.match(render(PercentileScale,{value:null}),/unavailable/);
});
const { AppliedFilters } = await import('../src/components/screener/applied-filters.tsx');
const { Sparkline } = await import('../src/components/market/sparkline.tsx');
const { PriceChart } = await import('../src/components/price-chart.tsx');
const { pricesForTimeframe } = await import('../src/lib/market-data/prices.ts');
const { sparklineHistory, nearestChartIndex } = await import('../src/lib/market-data/chart-history.ts');
const { watchlistRows } = await import('../src/lib/watchlists/rows.ts');
const { calculateAnomalies } = await import('../src/lib/anomalies/index.ts');
test('applied filter summaries preserve signed thresholds, units and SMA false', () => {
 const html=render(AppliedFilters,{state:{numeric:{return20d:{value:-10,operator:'lt'},relVolume:{value:2,operator:'gte'}},sma:{aboveSma50:false},sort:'symbol',direction:'asc'}});
 assert.match(html,/20D return \(%\) &lt; -10/);
 assert.match(html,/Relative volume \(x\) ≥ 2/);
 assert.match(html,/at or below SMA50/);
});
test('six-month chart window clamps month-end and preview retains missing values without mutation', () => {
 const history=[{date:'2026-02-27',close:1},{date:'2026-02-28',close:2},{date:'2026-08-01',close:null},{date:'2026-08-31',close:3}];
 const original=structuredClone(history);
 assert.equal(pricesForTimeframe(history,'6M')[0].date,'2026-02-28');
 assert.equal(sparklineHistory(history)[0].close,null);
 assert.deepEqual(history,original);
 assert.ok(sparklineHistory(Array.from({length:100},(_,i)=>({date:'2026-08-31',close:i}))).length<=32);
 const html=render(Sparkline,{history:sparklineHistory(history),symbol:'TEST'});
 assert.match(html,/unavailable/); assert.ok(!html.includes('<polyline'));
});
test('price inspection picks nearest actual date, handles endpoints, and has accessible controls', () => {
 const history=[{date:'2026-10-01',close:10},{date:'2026-10-02',close:null},{date:'2026-10-05',close:12}];
 assert.equal(nearestChartIndex(history,-1),0);
 assert.equal(nearestChartIndex(history,1),2);
 assert.equal(nearestChartIndex(history,.25),1);
 const html=render(PriceChart,{history,symbol:'TEST'});
 assert.match(html,/6M/); assert.ok(!html.includes('type="range"')); assert.match(html,/Use left and right arrows/);
 assert.match(html,/Some closes are missing/); assert.ok(!html.includes('<polyline'));
});
test('watchlists reuse anomaly engine and load each symbol once', async () => {
 const history=Array.from({length:100},(_,i)=>({date:new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10),close:100+Math.sin(i),volume:1000+i}));
 history.at(-1).close=130;
 let calls=0;
 const stock={symbol:'TEST',name:'Test'};
 const rows=await watchlistRows([stock,stock],async()=>{calls++;return {history,currency:'USD',quote:null};});
 assert.equal(calls,1);
 assert.deepEqual(rows[0].anomalies,calculateAnomalies(history,history.at(-1).date));
 assert.equal(rows[0].anomalies.status,'flagged');
 const failed=await watchlistRows([stock],async()=>{throw new Error('failure');});
 assert.equal(failed[0].anomalies.status,'unavailable');
});

test('chart retains the full session domain when edge closes are missing', () => {
 const history=[{date:'2026-10-01',close:null},{date:'2026-10-02',close:10},{date:'2026-10-05',close:12},{date:'2026-10-06',close:null}];
 assert.equal(nearestChartIndex(history,0),0);
 assert.equal(nearestChartIndex(history,1),3);
 const html=render(PriceChart,{history,symbol:'TEST'});
 assert.match(html,/2026-10-06/);
 assert.match(html,/Close unavailable/);
 assert.match(html,/4 daily observations/);
 assert.ok(!html.includes('<polyline'));
});

test('session field draws only latest-session finite returns, ordered, with engine flags and no mutation', () => {
 const row = (symbol, value, date='2026-10-20', failed=false, status='not_flagged') => ({ symbol, failed, metrics:{asOf:date,return1d:{value}}, anomalies:{status} });
 const rows=[row('B',.02),row('A',-.03,'2026-10-20',false,'flagged'),row('C',.02),row('OLD',.5,'2026-10-19'),row('FAIL',.1,'2026-10-20',true),row('NULL',null),row('INF',Infinity)];
 const before=structuredClone(rows);
 assert.deepEqual(sessionReturns(rows),[{symbol:'A',value:-.03,flagged:true},{symbol:'B',value:.02,flagged:false},{symbol:'C',value:.02,flagged:false}]);
 const breadth=universeBreadth(rows);assert.equal(sessionReturns(rows).length,breadth.advancing+breadth.declining+breadth.unchanged);
 assert.deepEqual(rows,before);assert.deepEqual(sessionReturns([]),[]);
});

test('stock volume study uses a complete shared baseline and never fabricates missing volume', async () => {
 const { StockVolumeStudy } = await import('../src/components/stock-volume-study.tsx');
 const history = Array.from({length:25},(_,i)=>({date:`2026-10-${String(i+1).padStart(2,'0')}`,volume:i===24?120:50}));
 const html = renderToStaticMarkup(createElement(StockVolumeStudy,{history,relativeVolume:2.4}));
 assert.equal((html.match(/<rect/g)||[]).length,21);assert.match(html,/prior mean 50 shares, relative volume 2.40×/);assert.match(html,/volume-baseline/);
 const missingHistory=history.map((point,i)=>i===10?{...point,volume:null}:point);
 const missing = renderToStaticMarkup(createElement(StockVolumeStudy,{history:missingHistory,relativeVolume:null}));
 assert.equal((missing.match(/<rect/g)||[]).length,20);assert.match(missing,/volume-gap/);
 assert.match(missing,/Volume baseline unavailable · no reference drawn/);assert.doesNotMatch(missing,/volume-baseline/);
 const zero=renderToStaticMarkup(createElement(StockVolumeStudy,{history:history.map((point,i)=>i===24?{...point,volume:0}:point),relativeVolume:0}));
 assert.match(zero,/prior mean 50 shares, relative volume 0.00×/);assert.match(zero,/volume-baseline/);
 assert.match(renderToStaticMarkup(createElement(StockVolumeStudy,{history:history.slice(0,5),relativeVolume:2})),/fewer than 21 stored sessions/);
});

test('screener census shows every screened security once, matches first, unavailable never as a result', async () => {
 const { ScreenerCensus } = await import('../src/components/screener/census.tsx');
 const row = symbol => ({ symbol });
 const results = { matches:[row('B'),row('A')], excluded:[{row:row('D'),status:'unavailable'},{row:row('C'),status:'no_match'},{row:row('E'),status:'failed'}], counts:{total:5,nonMatching:1,unavailable:1,failed:1} };
 const html = renderToStaticMarkup(createElement(ScreenerCensus,{results}));
 assert.deepEqual([...html.matchAll(/data-status="([a-z_]+)"/g)].map(m=>m[1]),['match','match','no_match','unavailable','failed']);
 assert.deepEqual([...html.matchAll(/href="\/stocks\/([A-Z])"/g)].map(m=>m[1]),['B','A','C','D','E']);
 assert.match(html,/5 securities screened: 2 match, 1 do not match, 1 lack an active filter’s data, 1 failed to load/);
});

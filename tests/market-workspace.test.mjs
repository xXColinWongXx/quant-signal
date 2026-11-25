import assert from 'node:assert/strict';import test from 'node:test';
import {prioritizeBrief} from '../src/lib/daily-brief/prioritize.ts';
import {calculateMetrics} from '../src/lib/metrics/index.ts';import {classifyAnomalies} from '../src/lib/anomalies/index.ts';
import './helpers/register-tsx.mjs';import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';
const {DailyMarketBrief}=await import('../src/components/market/daily-brief.tsx');
const {ActivityDashboard}=await import('../src/components/unusual-activity/dashboard.tsx');
const base={session:'2026-11-20',previousSession:'2026-11-19',entries:[],counts:{new:0,persistent:0,cleared:0,normal:0,unavailable:0},changes:{relativeVolume:[],returnZScore:[],volatilityPercentile:[],return20d:[]},stale:0};
const entry=(symbol,transition,added=[],removed=[])=>({symbol,name:symbol,transition,added,removed,currentReasons:added,previousReasons:removed,unavailable:null});
test('brief priority is categorical then absolute z change then symbol, without mutation',()=>{
 const brief={...base,entries:[entry('Z','cleared'),entry('C','persistent',['Volume']),entry('B','new'),entry('A','new')],changes:{...base.changes,returnZScore:[{symbol:'B',before:0,after:3},{symbol:'A',before:0,after:1}]}};const copy=structuredClone(brief);
 assert.deepEqual(prioritizeBrief(brief).map(f=>f.entry.symbol),['B','A','C']);assert.deepEqual(brief,copy);assert.deepEqual(prioritizeBrief(brief,0),[]);
});
test('quiet fallback never labels metric ranks as anomalies or includes unavailable comparisons',()=>{
 const brief={...base,entries:[entry('A','normal'),entry('B','unavailable')],changes:{...base.changes,relativeVolume:[{symbol:'B',before:1,after:5},{symbol:'A',before:1,after:2}]}};
 const focus=prioritizeBrief(brief);assert.equal(focus.length,1);assert.equal(focus[0].entry.symbol,'A');assert.match(focus[0].category,/not an anomaly claim/);assert.equal(prioritizeBrief(base).length,0);
});
test('full comparisons are secondary while focused links are available immediately',()=>{
 const brief={...base,entries:[entry('A','new',['Large Price Move'])],counts:{...base.counts,new:1}};
 const html=renderToStaticMarkup(createElement(DailyMarketBrief,{brief}));
 assert.match(html,/brief-focus/);assert.match(html,/Analyze A/);assert.match(html,/<details class="brief-all"><summary>All session changes/);assert.doesNotMatch(html,/Today.s Market/);
});
test('freshness stays adjacent to briefing and never relabels stale history as today',()=>{
 const row={symbol:'A',metrics:calculateMetrics([],null),freshness:{status:'stale',latestSession:base.session,lastAttempt:'2026-11-21T07:00:00Z',lastSuccess:null,refreshFailed:true}};
 const html=renderToStaticMarkup(createElement(DailyMarketBrief,{brief:base,rows:[row]}));assert.match(html,/failed refreshes/);assert.match(html,/not today/);assert.match(html,/Nov 20/);
 const healthy=renderToStaticMarkup(createElement(DailyMarketBrief,{brief:base,rows:[{...row,freshness:{...row.freshness,status:'current',refreshFailed:false}}]}));assert.match(healthy,/within the freshness window/);
});
test('activity monitor initially mounts only ten sorted rows, preserving all-row action',()=>{
 const v=value=>({value,reason:null});const anomalies=classifyAnomalies({returnZScore:v(3),volumeZScore:v(0),relativeVolume:v(1),volatilityPercentile:v(50)},base.session);
 const rows=Array.from({length:15},(_,i)=>({symbol:`S${String(i).padStart(2,'0')}`,name:'Stock',price:100,currency:'USD',priceAsOf:base.session,metrics:calculateMetrics([],null),anomalies,freshness:{status:'stale'}}));
 const html=renderToStaticMarkup(createElement(ActivityDashboard,{rows,showHighlights:false,uniformlyStale:true}));assert.equal((html.match(/<tr>/g)||[]).length,11);assert.match(html,/View all 15 unusual stocks/);assert.doesNotMatch(html,/Refresh needs attention/);
 const mixed=renderToStaticMarkup(createElement(ActivityDashboard,{rows,showHighlights:false}));assert.match(mixed,/Refresh needs attention/);
});
test('equal priority resolves by symbol and quiet highlights omit changes hidden by rounding',()=>{
 const brief={...base,entries:[entry('B','new'),entry('A','new')]};
 assert.deepEqual(prioritizeBrief(brief).map(f=>f.entry.symbol),['A','B']);
 const quiet={...base,entries:[entry('A','normal')],changes:{...base.changes,relativeVolume:[{symbol:'A',before:1,after:1.00001}]}};
 assert.deepEqual(prioritizeBrief(quiet),[]);
 const html=renderToStaticMarkup(createElement(DailyMarketBrief,{brief:quiet}));
 assert.match(html,/No new anomalies/);assert.match(html,/No comparable changes to highlight/);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {chartMovingAverage,chartObservation,chartWindow,volumeReference} from '../src/lib/market-data/chart-view.ts';
import {simpleMovingAverage} from '../src/lib/metrics/moving-averages.ts';
import {calculateMetrics} from '../src/lib/metrics/index.ts';
import './helpers/register-tsx.mjs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const {PriceChart}=await import('../src/components/price-chart.tsx');
const history=Array.from({length:130},(_,i)=>({date:new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10),close:100+i+Math.sin(i),volume:1000+i}));

test('overlays use full warm-up and equal shared metrics on every visible session',()=>{
 const visible=chartWindow(history,'1M');const copy=structuredClone(history);
 for(const n of [20,50]) { const points=chartMovingAverage(history,visible,n); for(let i=0;i<visible.length;i++)assert.equal(points[i].value,simpleMovingAverage(history,n,visible[i].date).value);assert.ok('value' in points[0]); }
 assert.deepEqual(history,copy);
});
test('optimized overlay preserves missing, duplicate, malformed and future-date semantics',()=>{
 const cases=[history.map((p,i)=>i===90?{...p,close:null}:p),[...history,history[90]],history.map((p,i)=>i===129?{...p,date:'bad'}:p),[...history].reverse()];
 for(const input of cases)for(const n of [20,50])for(const point of chartMovingAverage(input,history.slice(80,100),n))assert.equal(point.value??null,simpleMovingAverage(input,n,point.time).value);
 const future=[...history,{date:'2030-01-01',close:999999,volume:999999}];assert.deepEqual(chartMovingAverage(future,history,20),chartMovingAverage(history,history,20));
});
test('coordinated readout uses the same selected-session engine and excludes future evidence',()=>{
 const date=history[100].date;const inspected=chartObservation(history,date),metrics=calculateMetrics(history,date);
 assert.deepEqual(inspected.dailyReturn,metrics.return1d);assert.deepEqual(inspected.relativeVolume,metrics.relativeVolume);assert.deepEqual(inspected.sma20,metrics.sma20);assert.deepEqual(inspected.sma50,metrics.sma50);
 assert.deepEqual(inspected,chartObservation(history.slice(0,101),date));
});
test('volume reference preserves valid zero current volume and explicit missing baseline',()=>{
 const h=history.slice(0,21).map(p=>({...p,volume:50}));h.at(-1).volume=0;
 assert.equal(volumeReference(h,h.at(-1).date).value,50);assert.equal(chartObservation(h,h.at(-1).date).relativeVolume.value,0);
 h[3].volume=null;assert.equal(volumeReference(h,h.at(-1).date).value,null);
 assert.equal(volumeReference(h.slice(0,5),h[4].date).reason,'insufficient_history');
});
test('chart exposes exact volume, bounded date selection, overlay controls and analysis boundary',()=>{
 const bounded=history.slice(0,100);const html=renderToStaticMarkup(createElement(PriceChart,{history:bounded,symbol:'TEST'}));
 assert.match(html,/Inspect chart session/);assert.match(html,/Reset zoom/);assert.match(html,/SMA20 · dashed/);assert.match(html,/SMA50 · dotted/);assert.match(html,/Resume hover/);assert.match(html,/1,099 shares/);assert.match(html,/Page analysis: 2026-04-10/);
 assert.doesNotMatch(html,/2026-05-10/);assert.match(html,/Volume’s baseline excludes/);assert.match(html,/Candles.*disabled|disabled=""[^>]*aria-pressed="false"/);
});

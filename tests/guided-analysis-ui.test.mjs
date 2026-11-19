import assert from 'node:assert/strict';
import test from 'node:test';
import './helpers/register-tsx.mjs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateMetrics} from '../src/lib/metrics/index.ts';
import {calculateAnomalies} from '../src/lib/anomalies/index.ts';
const {StockExplanation}=await import('../src/components/education/stock-explanation.tsx');
test('guided analysis is an optional disclosure with no fabricated missing evidence',()=>{
 const html=renderToStaticMarkup(createElement(StockExplanation,{symbol:'AAA',metrics:calculateMetrics([],null),snapshot:calculateAnomalies([],null),quote:null}));
 assert.match(html,/Guided analysis/);assert.match(html,/Walk through the evidence/);assert.doesNotMatch(html,/<details[^>]*open|undefined|NaN/);assert.match(html,/incomplete/);
});
test('evidence links reuse canonical glossary anchors and preserve dates',()=>{
 const history=Array.from({length:100},(_,i)=>({date:new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10),close:100+i+Math.sin(i),volume:1000+i}));const date=history.at(-1).date;
 const html=renderToStaticMarkup(createElement(StockExplanation,{symbol:'AAA',metrics:calculateMetrics(history,date),snapshot:calculateAnomalies(history,date),quote:{price:history.at(-1).close,asOf:date,previousClose:history.at(-2).close}}));
 for(const id of ['return1d','return5d','return20d','relativeVolume','returnZScore','sma20','sma50','volatility20d'])assert.ok(html.includes(`/learn/glossary#${id}`),id);
 assert.ok(html.includes(`dateTime="${date}"`));
});

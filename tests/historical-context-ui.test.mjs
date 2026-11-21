import assert from 'node:assert/strict';import test from 'node:test';import './helpers/register-tsx.mjs';import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {historicalContext} from '../src/lib/historical-context/index.ts';
const {HistoricalContext}=await import('../src/components/historical-context.tsx');
const base=historicalContext([],null);
test('unavailable and zero-match states explain rather than fabricate outcomes',()=>{
 const html=renderToStaticMarkup(createElement(HistoricalContext,{report:base}));assert.match(html,/valid stored session/);
 const empty={...base,message:null,criteria:{reason:'returnZScore',label:'Large Price Move',momentumSign:-1,returnZSign:-1}};
 const zero=renderToStaticMarkup(createElement(HistoricalContext,{report:empty}));assert.match(zero,/No sufficiently similar/);assert.match(zero,/negative return z-score/);assert.match(zero,/glossary#historicalOutcomes/);assert.doesNotMatch(zero,/expected return|probability of success|87% similar/);
});
test('few events have caution and horizon-specific sample counts',()=>{
 const report={...base,message:null,criteria:{reason:'returnZScore',label:'Large Price Move',momentumSign:1,returnZSign:1},events:[]};
 // Use an empty event table fixture with one available historical row, without changing calculations.
 const h=Array.from({length:85},(_,i)=>({date:new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),close:100+Math.sin(i),volume:1000+Math.cos(i)*20}));h[82].close=130;h[84].close=140;
 const actual=historicalContext(h,h.at(-1).date);assert.ok(actual.events.length>0 && actual.events.length<5);
 const html=renderToStaticMarkup(createElement(HistoricalContext,{report:{...report,...actual}}));assert.match(html,/limited historical context/);assert.match(html,/Positive \/ available/);assert.match(html,/not a forecast/);assert.match(html,/Inspect/);
});

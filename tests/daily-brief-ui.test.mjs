import assert from 'node:assert/strict';
import test from 'node:test';
import './helpers/register-tsx.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const { DailyMarketBrief } = await import('../src/components/market/daily-brief.tsx');
const base = { session:'2026-11-06',previousSession:'2026-11-05',entries:[],counts:{new:0,persistent:0,cleared:0,normal:0,unavailable:0},changes:{relativeVolume:[],returnZScore:[],volatilityPercentile:[],return20d:[]},stale:0 };
const render = brief => renderToStaticMarkup(createElement(DailyMarketBrief,{brief}));
test('quiet brief remains compact and explicitly scoped to stored sessions',()=>{
 const html=render(base);
 assert.match(html,/No new anomalies among fully comparable stocks/);
 assert.match(html,/dateTime="2026-11-05"/);
 assert.match(html,/dateTime="2026-11-06"/);
 assert.doesNotMatch(html,/Largest available changes|Show 0 more/);
});
test('partial stale comparisons remain unknown rather than normal',()=>{
 const html=render({...base,stale:1,counts:{...base.counts,unavailable:1},entries:[{symbol:'AAA',name:'Alpha',transition:'unavailable',unavailable:'Previous comparison session is missing.',added:[],removed:[],currentReasons:[],previousReasons:[]}]});
 assert.match(html,/not fully comparable/);assert.match(html,/Incomplete comparisons remain unknown/);
 assert.match(html,/not today/);assert.match(html,/Previous comparison session is missing/);
});
test('reason changes and metric pairs retain links, units and education',()=>{
 const html=render({...base,counts:{...base.counts,persistent:1},entries:[{symbol:'AAA',name:'Alpha',transition:'persistent',unavailable:null,added:['Elevated Volume'],removed:['Large Price Move'],currentReasons:['Elevated Volume'],previousReasons:['Large Price Move']}],changes:{...base.changes,relativeVolume:[{symbol:'AAA',name:'Alpha',before:0.9,after:2.4}]}});
 for(const text of ['New reason:','Elevated Volume','No longer triggered:','Large Price Move','0.90','2.40','ranking alone is not an anomaly','Higher'])assert.ok(html.includes(text),text);
 assert.match(html,/href="\/stocks\/AAA"/);assert.match(html,/How to read session changes/);
});

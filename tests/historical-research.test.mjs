import assert from 'node:assert/strict';
import test from 'node:test';
import './helpers/register-tsx.mjs';
import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {historicalComparisons} from '../src/lib/historical-context/index.ts';
import {researchData,researchSelection,sortEvents,outcomeDistribution,eventHref,researchOrigin,researchReturnHref} from '../src/lib/historical-context/presentation.ts';
const {HistoricalExplorer}=await import('../src/components/historical-explorer.tsx');
const h=Array.from({length:260},(_,i)=>({date:new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),close:100+i*.1+Math.sin(i)*3+(i%31===0?12:0),volume:1000+i*2+(i%17===0?2000:Math.sin(i)*100)}));h.at(-1).close=500;h.at(-1).volume=10000;
const reports=historicalComparisons(h,h.at(-1).date),data=researchData(reports,new Set([h[100].date]));
test('compact client evidence deduplicates events and retains exact outcomes and selection coverage',()=>{
 const unique=new Set(reports.flatMap(r=>r.events.map(e=>e.date)));assert.equal(data.events.length,unique.size);
 assert.ok(JSON.stringify(data).length<JSON.stringify(reports).length*.5);
 for(const event of data.events){const original=reports.flatMap(r=>r.events).find(e=>e.date===event.date);assert.deepEqual(event.outcomes,original.outcomes);assert.equal(event.inspectable,event.date===h[100].date);assert.ok(!('metrics' in event));}
});
test('sort order uses selected horizon, unavailable last, deterministic ties and immutable input',()=>{
 const make=(date,value)=>({date,outcomes:{1:{value},5:{value:value===null?null:-value},20:{value}}});
 const events=[make('2025-01-01',null),make('2025-01-02',0),make('2025-01-03',-.1),make('2025-01-04',.2)];
 assert.deepEqual(sortEvents(events,1,'lowest').map(e=>e.date),['2025-01-03','2025-01-02','2025-01-04','2025-01-01']);
 assert.equal(sortEvents(events,5,'lowest')[0].date,'2025-01-04');assert.equal(sortEvents(events,1,'highest').at(-1).date,'2025-01-01');assert.equal(events[0].date,'2025-01-01');
});
test('empirical distribution includes zero and outliers, omits missing without fabricating values',()=>{
 const events=[null,0,-.2,10].map((value,i)=>({date:String(i),outcomes:{5:{value}}}));
 const d=outcomeDistribution(events,5);assert.equal(d.values.length,3);assert.equal(d.low,-.2);assert.equal(d.high,10);assert.deepEqual(d.values.map(v=>v.value),[-.2,0,10]);
 assert.equal(outcomeDistribution([events[1]],5).values.length,1);assert.ok(outcomeDistribution([events[1]],5).high>0);assert.equal(outcomeDistribution([events[0]],5).values.length,0);
});
test('event navigation restores original cutoff, condition, horizon, ordering and Market context safely',()=>{
 const selection={condition:'volumeZScore',horizon:20,order:'lowest'}, origin=researchOrigin('2026-11-30',selection);
 const href=eventHref('NVDA','2025-01-02',origin,'view=declining&sort=symbol','2026-11-27');
 const event=new URL(href,'https://example.test');assert.equal(event.searchParams.get('date'),'2025-01-02');
 const back=new URL(researchReturnHref('NVDA',event.searchParams.get('research'),event.searchParams.get('market'),event.searchParams.get('marketDate')),'https://example.test');
 assert.equal(back.pathname,'/stocks/NVDA');assert.equal(back.searchParams.get('date'),'2026-11-30');assert.deepEqual(researchSelection(back.searchParams),selection);assert.equal(back.searchParams.get('marketDate'),'2026-11-27');assert.equal(back.hash,'#historical-context');
 assert.equal(researchReturnHref('NVDA','https://evil.example'),null);assert.equal(researchReturnHref('NVDA','date=2026-02-30'),null);
 assert.deepEqual(researchSelection(new URLSearchParams('condition=custom&horizon=99&order=bad')),{condition:'',horizon:5,order:'newest'});
});
test('interactive presentation exposes only triggered choices, exact sample counts and numerical alternatives',()=>{
 const html=renderToStaticMarkup(createElement(HistoricalExplorer,{data,symbol:'NVDA',pointInTime:true,initial:{condition:reports[1].criteria.reason,horizon:20,order:'lowest'}}));
 assert.match(html,/Historical matching condition/);assert.match(html,/20-session outcome distribution/);assert.match(html,/Available outcomes/);assert.match(html,/Unavailable/);assert.match(html,/zero|Zero/);assert.match(html,/selection bias/);assert.match(html,/not independent/);assert.match(html,/Selected historical event/);assert.match(html,/Return z-score/);assert.match(html,/Volume z-score/);assert.match(html,/Inspect \d+ matched sessions/);assert.doesNotMatch(html,/win probability|normal distribution/);
});
test('SVG tooltip titles contain a single string for consistent browser hydration',async()=>{
 const {renderToString}=await import('react-dom/server');
 const html=renderToString(createElement(HistoricalExplorer,{data}));
 for(const title of html.matchAll(/<title>(.*?)<\/title>/g))assert.doesNotMatch(title[1],/<!--/);
 assert.match(html,/<title>\d{4}-\d{2}-\d{2}: /);
});
test('a shared link to a non-triggered condition explains the default instead of silently relaxing criteria',()=>{
 const single={...data,comparisons:[data.comparisons[0]]};
 const html=renderToStaticMarkup(createElement(HistoricalExplorer,{data:single,initial:{condition:data.comparisons[1].criteria.reason,horizon:5,order:'newest'}}));
 assert.match(html,/requested condition did not trigger/);assert.match(html,/Showing the default comparison/);
});
test('event and research-return links carry Screener context unchanged alongside Market context',()=>{
 const origin=researchOrigin('2026-11-30',{condition:'',horizon:5,order:'newest'}),screen='date=2026-11-27&relVolume=2';
 const event=new URL(eventHref('NVDA','2025-01-02',origin,undefined,null,screen),'https://example.test');assert.equal(event.searchParams.get('screen'),screen);assert.equal(event.searchParams.get('market'),null);
 const back=new URL(researchReturnHref('NVDA',event.searchParams.get('research'),undefined,null,event.searchParams.get('screen')),'https://example.test');assert.equal(back.searchParams.get('screen'),screen);
 assert.equal(new URL(eventHref('NVDA','2025-01-02',origin),'https://example.test').searchParams.has('screen'),false);
});
test('event and research-return links carry Watchlist context alongside Screener context',()=>{
 const origin=researchOrigin('2026-11-30',{condition:'',horizon:5,order:'newest'}),screen='relVolume=2',watch='activity=new&sort=return1d';
 const event=new URL(eventHref('NVDA','2025-01-02',origin,undefined,null,screen,watch),'https://example.test');assert.equal(event.searchParams.get('watch'),watch);assert.equal(event.searchParams.get('screen'),screen);
 const back=new URL(researchReturnHref('NVDA',event.searchParams.get('research'),undefined,null,event.searchParams.get('screen'),event.searchParams.get('watch')),'https://example.test');assert.equal(back.searchParams.get('watch'),watch);assert.equal(back.searchParams.get('screen'),screen);
 assert.equal(new URL(eventHref('NVDA','2025-01-02',origin,undefined,null,screen),'https://example.test').searchParams.has('watch'),false);
});

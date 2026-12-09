import assert from 'node:assert/strict';
import test from 'node:test';
import { watchlistRows } from '../src/lib/watchlists/rows.ts';
import { anomalyTransition } from '../src/lib/daily-brief/compare.ts';
import { calculateAnomalies } from '../src/lib/anomalies/index.ts';
import { monitoringState, monitoringQuery, monitoringRows, watchlistStockHref, watchlistReturnHref, needsDataAttention } from '../src/lib/watchlists/monitoring.ts';
import { safeResearchReturn } from '../src/lib/watchlists/research-return.ts';
const dates=Array.from({length:130},(_,i)=>new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10));
const history=(kind)=>dates.map((date,i)=>({date,close:100+i*.02+Math.sin(i)*.2,volume:(kind==='new'&&i===129)||(kind==='persistent'&&i>=128)||(kind==='cleared'&&i===128)?10000:1000+(i%9)*20}));
const prices=h=>({currency:'USD',source:'demo',history:h,quote:{price:h.at(-1).close,asOf:h.at(-1).date,previousClose:null}});
test('watchlist transitions reuse Market definitions and common preceding sessions',async()=>{
 const kinds=['new','persistent','cleared','normal'];
 const rows=await watchlistRows(kinds.map(symbol=>({symbol,name:symbol})),async symbol=>prices(history(symbol)),undefined,dates);
 for(const [i,row] of rows.entries()) {
  assert.equal(row.monitoring.transition,kinds[i]);
  const h=history(kinds[i]);
  const expected=anomalyTransition(calculateAnomalies(h.slice(0,-1),dates.at(-2)),row.anomalies);
  assert.deepEqual({transition:row.monitoring.transition,added:row.monitoring.added,removed:row.monitoring.removed},expected);
  assert.equal(row.recentCloses.length,20);
 }
});
test('missing preceding/common dates, incomplete rules, failed loads and stale rows stay transparent',async()=>{
 const stocks=['gap','old','volume','failed','stale'].map(symbol=>({symbol,name:symbol}));
 const rows=await watchlistRows(stocks,async symbol=>{
  if(symbol==='failed')throw Error('fixture');
  let h=history('normal');
  if(symbol==='gap')h=h.filter(p=>p.date!==dates.at(-2));
  if(symbol==='old')h=h.slice(0,-1);
  if(symbol==='volume')h=h.map(p=>({...p,volume:null}));
  return {...prices(h),...(symbol==='stale'?{freshness:{status:'stale'}}:{})};
 },undefined,dates);
 assert.deepEqual(rows.slice(0,4).map(row=>row.monitoring.transition),['unavailable','unavailable','unavailable','unavailable']);
 assert.match(rows[0].monitoring.unavailable,/Previous comparison session/);
 assert.equal(rows[0].recentCloses.at(-2).close,null);
 assert.equal(rows[1].recentCloses.at(-1).close,null);
 assert.equal(rows[4].monitoring.transition,'normal');
 assert.equal(monitoringRows(rows,'attention').length,5);
 assert.ok(rows.every(needsDataAttention));
 const unavailable=await watchlistRows([stocks[0]],async()=>prices(history('normal')),undefined,[]);
 assert.equal(unavailable[0].monitoring.transition,'unavailable');
});
test('monitoring filters compose with canonical URL state and safe research returns',()=>{
 const state=monitoringState(new URLSearchParams('list=11111111-1111-4111-8111-111111111111&activity=cleared&sort=return1d&direction=desc'));
 assert.deepEqual(monitoringState(new URLSearchParams(monitoringQuery(state))),state);
 const href=new URL(watchlistStockHref('AAPL',state,'2026-01-02'),'https://example.test');
 assert.equal(href.searchParams.get('date'),'2026-01-02');
 assert.equal(watchlistReturnHref(href.searchParams.get('watch')),`/watchlist?${monitoringQuery(state)}#watchlist-results`);
 for(const value of ['https://evil.test','//evil.test','/\\evil.test','/sign-out','/api/auth','/stocks/%2F%2Fevil.test'])assert.equal(safeResearchReturn(value),null,value);
 assert.equal(safeResearchReturn('/stocks/AAPL?watch=activity%3Dnew'),'/stocks/AAPL?watch=activity%3Dnew');
 assert.equal(watchlistReturnHref('list=one&list=two'),null);
 assert.equal(watchlistReturnHref('https://evil.test'),null);
 assert.equal(monitoringState(new URLSearchParams('activity=constructor')).category,'all');
});
test('bounded watchlist histories preserve metrics, transition evidence and previews',async()=>{
 const stock=[{symbol:'AAPL',name:'Apple'}],h=history('new');
 const full=await watchlistRows(stock,async()=>prices(h),undefined,dates);
 const bounded=await watchlistRows(stock,async()=>prices(h.slice(-82)),undefined,dates);
 assert.deepEqual(bounded,full);
});

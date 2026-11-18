import assert from 'node:assert/strict';
import test from 'node:test';
import {anomalyTransition,compareSessions} from '../src/lib/daily-brief/compare.ts';
import {classifyAnomalies,calculateAnomalies} from '../src/lib/anomalies/index.ts';
import {calculateMetrics} from '../src/lib/metrics/index.ts';
import {getUnusualActivity} from '../src/lib/unusual-activity/query.ts';
import {sortActivity} from '../src/lib/unusual-activity/sorting.ts';
import {screenRows} from '../src/lib/screener/evaluate.ts';
import {parseScreenerQuery} from '../src/lib/screener/filters.ts';
const value=v=>({value:v,reason:null});
const snapshot=(z=0,rv=1)=>classifyAnomalies({returnZScore:value(z),volumeZScore:value(0),relativeVolume:value(rv),volatilityPercentile:value(50)},'2026-11-16');
for(const [name,old,next,expected] of [
 ['new',snapshot(),snapshot(3),'new'],['persistent',snapshot(3),snapshot(-3),'persistent'],
 ['cleared',snapshot(3),snapshot(),'cleared'],['normal',snapshot(),snapshot(),'normal'],
])test(`anomaly transition: ${name}`,()=>assert.equal(anomalyTransition(old,next).transition,expected));
test('persistent anomaly reports added and removed engine reasons by identity',()=>{
 const result=anomalyTransition(snapshot(3),snapshot(0,3));
 assert.equal(result.transition,'persistent');assert.deepEqual(result.added,['High Relative Volume']);assert.deepEqual(result.removed,['Large Price Move']);
 assert.deepEqual(anomalyTransition(snapshot(3),snapshot(3)).added,[]);
});
test('partial/undefined checks cannot manufacture a normal-to-flagged or cleared transition',()=>{
 const missing=calculateAnomalies([],null);
 for(const pair of [[missing,snapshot(3)],[snapshot(3),missing],[missing,snapshot()]])assert.equal(anomalyTransition(...pair).transition,'unavailable');
});
function history(n=100,end='2026-11-16') {
 const dates=[];const d=new Date(end+'T00:00:00Z');
 while(dates.length<n){if(d.getUTCDay()!==0&&d.getUTCDay()!==6)dates.unshift(d.toISOString().slice(0,10));d.setUTCDate(d.getUTCDate()-1);}
 return dates.map((date,i)=>({date,close:100+i*.02+Math.sin(i*.7)*1.3,volume:1000+i*3+Math.sin(i)*50}));
}
function row(symbol,h){const asOf=h.at(-1)?.date??null;return{symbol,name:symbol,price:h.at(-1)?.close??null,currency:'USD',priceAsOf:asOf,failed:false,metrics:calculateMetrics(h,asOf),anomalies:calculateAnomalies(h,asOf)};}
const brief=(h,symbol='AAA')=>compareSessions([row(symbol,h)],new Map([[symbol,h]]));
test('Monday compares with Friday, not calendar-day minus one',()=>{
 const result=brief(history());assert.equal(result.session,'2026-11-16');assert.equal(result.previousSession,'2026-11-13');assert.equal(result.counts.unavailable,0);
});
test('holiday-like gaps use the previous observed date',()=>{
 const h=history().filter(p=>p.date!=='2026-11-13');assert.equal(brief(h).previousSession,'2026-11-12');
});
test('mixed-date stocks cannot substitute their own sessions; missing exact prior date is explicit',()=>{
 const h=history(),lag=h.slice(0,-1),gap=h.filter(p=>p.date!=='2026-11-13');
 const result=compareSessions([row('OK',h),row('LAG',lag),row('GAP',gap)],new Map([['OK',h],['LAG',lag],['GAP',gap]]));
 assert.match(result.entries[1].unavailable,/Latest comparison session/);assert.match(result.entries[2].unavailable,/Previous comparison session/);
 for(const list of Object.values(result.changes))assert.ok(list.every(change=>change.symbol==='OK'));
});
test('insufficient history and missing volume retain useful pairs without inventing anomaly transitions',()=>{
 const short=brief(history(30));assert.equal(short.counts.unavailable,1);assert.ok(short.changes.return20d.length);
 const h=history();h.at(-1).volume=null;const result=brief(h);assert.equal(result.counts.unavailable,1);assert.equal(result.changes.relativeVolume.length,0);assert.ok(result.changes.return20d.length);
});
test('empty and one-session histories yield explicit unavailable comparisons',()=>{
 assert.equal(compareSessions([],new Map()).session,null);
 assert.equal(brief(history(1)).previousSession,null);assert.equal(brief(history(1)).counts.unavailable,1);
});
test('future observations and a latest-session shock cannot leak into prior measurements',()=>{
 const h=history();h.at(-1).close=200;
 const current=row('AAA',h);const result=compareSessions([current],new Map([['AAA',h]]));
 assert.equal(result.counts.new,1);
 const prior=calculateMetrics(h.slice(0,-1),'2026-11-13');
 assert.equal(result.changes.return20d[0].before,prior.return20d.value);
 const future=[...h,{date:'2026-11-17',close:1e12,volume:1e12}];
 assert.deepEqual(compareSessions([current],new Map([['AAA',future]])),result);
});
test('change ordering uses absolute raw difference and stable symbol ties, including zero values',()=>{
 const h=history();const rows=['BBB','AAA','CCC'].map(symbol=>row(symbol,h));
 rows[0].metrics.return20d=value(0);rows[1].metrics.return20d=value(0);rows[2].metrics.return20d=value(3);
 const result=compareSessions(rows,new Map(rows.map(r=>[r.symbol,h])));
 assert.deepEqual(result.changes.return20d.map(c=>c.symbol),['CCC','AAA','BBB']);assert.equal(result.changes.return20d[1].after,0);
});
test('quiet complete day has normal counts, while stale data remains dated',()=>{
 const h=history();const current=row('AAA',h);current.anomalies=snapshot();current.freshness={status:'stale'};
 const result=compareSessions([current],new Map([['AAA',h]]));
 assert.equal(result.counts.new,0);assert.equal(result.counts.normal,1);assert.equal(result.stale,1);
});
test('brief composition loads each stock once and leaves current rows/rankings/screens identical',async()=>{
 const universe=['AAA','BBB'].map(symbol=>({symbol,name:symbol}));let calls=0;
 const load=async symbol=>{calls++;const h=history();if(symbol==='BBB')h.at(-1).close=200;return{history:h,currency:'USD',source:'demo',quote:{price:h.at(-1).close,previousClose:h.at(-2).close,asOf:h.at(-1).date}};};
 const old=await getUnusualActivity(universe,load);calls=0;const next=await getUnusualActivity(universe,load,{brief:true});
 assert.equal(calls,2);assert.ok(next.brief);const unchanged={...next};delete unchanged.brief;assert.deepEqual(unchanged,old);
 for(const key of ['returnZScore','relativeVolume','return20d','symbol'])assert.deepEqual(sortActivity(next.flagged,key),sortActivity(old.flagged,key));
 const {state}=parseScreenerQuery({return20d:'10'});assert.deepEqual(screenRows(next.rows,state),screenRows(old.rows,state));
});

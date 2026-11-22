import assert from 'node:assert/strict';import test from 'node:test';
import {pricesFromStorage} from '../src/lib/market-data/read.ts';
import {freshnessMessage} from '../src/lib/market-data/freshness.ts';
const state={attemptedAt:new Date('2026-11-21T07:23:00Z'),succeededAt:new Date('2026-11-21T07:30:00Z'),checkedThrough:'2026-11-20',errorCode:null};
const bars=[{date:'2026-11-20',close:100,volume:1000}];
test('Friday coverage remains healthy through weekend and Monday before next scheduled run',()=>{
 for(const now of ['2026-11-22T23:00:00Z','2026-11-23T20:00:00Z','2026-11-24T06:00:00Z'])assert.equal(pricesFromStorage(null,bars,state,new Date(now)).freshness.status,'current',now);
 assert.equal(pricesFromStorage(null,bars,state,new Date('2026-11-24T08:00:00Z')).freshness.status,'stale');
});
test('stale history remains stale even with a recent successful request',()=>{
 const result=pricesFromStorage(null,[{date:'2026-11-06',close:100}],state,new Date('2026-11-21T08:00:00Z'));
 assert.equal(result.freshness.status,'stale');assert.equal(result.freshness.refreshFailed,false);assert.equal(result.freshness.lastAttempt,state.attemptedAt.toISOString());assert.equal(result.freshness.checkedThrough,'2026-11-20');
});
test('missing attempts, no successful run, failure and unavailable history remain distinct',()=>{
 const now=new Date('2026-11-21T08:00:00Z');
 assert.match(freshnessMessage(pricesFromStorage(null,bars,null,now).freshness),/No refresh attempt/);
 assert.match(freshnessMessage(pricesFromStorage(null,bars,{...state,succeededAt:null},now).freshness),/No successful/);
 assert.match(freshnessMessage(pricesFromStorage(null,bars,{...state,errorCode:'rate_limit'},now).freshness),/latest update failed/);
 assert.equal(pricesFromStorage(null,[],state,now).freshness.status,'unavailable');
});
test('weekday overdue checks and failures do not receive weekend grace',()=>{
 const old={...state,succeededAt:new Date('2026-11-18T07:23:00Z')};
 assert.equal(pricesFromStorage(null,bars,old,new Date('2026-11-21T08:00:00Z')).freshness.status,'stale');
 assert.equal(pricesFromStorage(null,bars,{...state,errorCode:'access'},new Date('2026-11-22T20:00:00Z')).freshness.status,'stale');
});

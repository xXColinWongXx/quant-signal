import assert from 'node:assert/strict';
import test from 'node:test';
import { reconstructStates, historicalContext, matchCriteria, matchesCriteria, forwardOutcomes, summarizeOutcomes } from '../src/lib/historical-context/index.ts';
import {calculateMetrics} from '../src/lib/metrics/index.ts';
import {calculateAnomalies, classifyAnomalies} from '../src/lib/anomalies/index.ts';
const history=(n=260)=>Array.from({length:n},(_,i)=>({date:new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),close:100+i*.1+Math.sin(i)*3+(i%31===0?12:0),volume:1000+i*2+(i%17===0?2000:Math.sin(i)*100)}));
const v=value=>({value,reason:null});
function state(z=3,momentum=.1){const metrics={...calculateMetrics([],null),asOf:'2026-01-01',return20d:v(momentum)};return{date:metrics.asOf,metrics,anomalies:classifyAnomalies({returnZScore:v(z),volumeZScore:v(0),relativeVolume:v(1),volatilityPercentile:v(50)},metrics.asOf)};}
test('rolling reconstruction equals existing engine at every session',()=>{
 const h=history(110);for(const s of reconstructStates(h)){assert.deepEqual(s.metrics,calculateMetrics(h,s.date));assert.deepEqual(s.anomalies,calculateAnomalies(h,s.date));}
});
test('missing volume and close preserve engine unavailable results',()=>{
 const h=history(110);h[88].volume=null;h[90].close=null;for(const s of reconstructStates(h).slice(85)){assert.deepEqual(s.metrics,calculateMetrics(h,s.date));assert.deepEqual(s.anomalies,calculateAnomalies(h,s.date));}
});
test('criteria include exact threshold, momentum sign and signed price-move context',()=>{
 const criteria=matchCriteria(state());assert.equal(matchesCriteria(state(2),criteria),true);assert.equal(matchesCriteria(state(1.999),criteria),false);assert.equal(matchesCriteria(state(-3),criteria),false);assert.equal(matchesCriteria(state(3,-.1),criteria),false);assert.equal(matchesCriteria(state(3,0),criteria),false);assert.equal(matchesCriteria(state(3,null),criteria),null);assert.equal(matchesCriteria(state(-3),matchCriteria(state(-4))),true);
});
test('same selected reason is required; no requirement to match additional reasons',()=>{
 const s=state();const c=matchCriteria(s);s.anomalies=classifyAnomalies({returnZScore:v(0),volumeZScore:v(4),relativeVolume:v(3),volatilityPercentile:v(99)},s.date);assert.equal(matchesCriteria(s,c),false);assert.equal(matchCriteria(s).reason,'volumeZScore');
});
test('zero matches, missing current metrics and non-anomalous states are explicit',()=>{
 const h=history(62);h.at(-1).close=500;const r=historicalContext(h,h.at(-1).date);assert.ok(r.criteria);assert.equal(r.events.length,0);
 assert.equal(historicalContext([],null).criteria,null);assert.equal(historicalContext(history(10),history(10).at(-1).date).criteria,null);
 const flat=history(100).map(p=>({...p,close:100,volume:1000}));assert.equal(historicalContext(flat,flat.at(-1).date).criteria,null);
});
test('forward returns use 1/5/20 observed sessions and exclude incomplete horizons',()=>{
 const h=history(21).map((p,i)=>({...p,close:100+i}));const o=forwardOutcomes(h,0);for(const n of [1,5,20])assert.ok(Math.abs(o[n].value-n/100)<1e-12);
 assert.equal(forwardOutcomes(h,20)[1].value,null);assert.equal(forwardOutcomes(h,1)[20].value,null);h[3].close=null;assert.equal(forwardOutcomes(h,0)[5].value,null);assert.notEqual(forwardOutcomes(h,0)[1].value,null);
});
test('summary uses available counts, median/mean, strictly positive counts and range',()=>{
 const result=summarizeOutcomes([-.2,0,.1,.5,null]);assert.ok(Math.abs(result.average-.1)<1e-12);assert.deepEqual({...result,average:.1},{count:4,median:.05,average:.1,positive:2,worst:-.2,best:.5});assert.equal(summarizeOutcomes([1,3,8]).median,3);assert.equal(summarizeOutcomes([]).median,null);
});
test('future outcomes cannot affect earlier metrics or criteria; as-of truncates all horizons',()=>{
 const h=history();const before=reconstructStates(h.slice(0,150));const altered=h.map((p,i)=>i>=150?{...p,close:p.close*5,volume:999999}:p);assert.deepEqual(reconstructStates(altered).slice(0,150),before);
 assert.deepEqual(historicalContext(h,h[149].date),historicalContext(altered,h[149].date));
 const c=matchCriteria(state());assert.deepEqual(before.map(s=>matchesCriteria(s,c)),reconstructStates(altered).slice(0,150).map(s=>matchesCriteria(s,c)));
});
test('many matches are chronological, exclude current event and have independent horizon counts',()=>{
 const h=history(400);h.at(-1).volume=5000;const r=historicalContext(h,h.at(-1).date);assert.ok(r.events.length>3);assert.ok(r.events.every(e=>e.date<r.asOf));assert.deepEqual(r.events.map(e=>e.date),r.events.map(e=>e.date).sort());assert.ok(r.summaries[20].count<=r.summaries[1].count);
});
test('invalid or duplicate dates never fabricate historical events',()=>{
 const h=history();assert.equal(historicalContext([...h,h[50]],h.at(-1).date).events.length,0);assert.equal(reconstructStates([{date:'bad',close:100}]).length,0);
});

test('historical rule configuration matches the current engine configuration',()=>{
 const h=history(100);const config={...state().anomalies.config,returnLookback:30,volumeLookback:10,volatilityLookback:25,returnZThreshold:3};
 for(const s of reconstructStates(h,config).slice(60))assert.deepEqual(s.anomalies,calculateAnomalies(h,s.date,config));
});

test('all triggered comparisons preserve default, qualification and cutoff independently', async()=>{
 const {historicalComparisons}=await import('../src/lib/historical-context/index.ts');
 const h=history(260);h.at(-1).close=500;h.at(-1).volume=10000;
 const asOf=h.at(-1).date, current={metrics:calculateMetrics(h,asOf),anomalies:calculateAnomalies(h,asOf)};
 const reports=historicalComparisons(h,asOf,current);
 assert.ok(reports.length>=3);assert.deepEqual(reports[0],historicalContext(h,asOf,current));
 assert.deepEqual(reports.map(r=>r.criteria.reason),current.anomalies.reasons.map(r=>r.id));
 const states=reconstructStates(h.slice(0,-1));
 for(const r of reports){
   assert.deepEqual(r.events.map(e=>e.date),states.filter(s=>matchesCriteria(s,r.criteria)===true).map(s=>s.date));
   assert.equal(r.eligible+r.excluded,h.length-1);
   for(const n of [1,5,20])assert.deepEqual(r.summaries[n],summarizeOutcomes(r.events.map(e=>e.outcomes[n].value)));
 }
 const future={date:'2026-12-31',close:9000,volume:999999};
 assert.deepEqual(historicalComparisons([...h,future],asOf,current),reports);
 assert.equal(matchCriteria({...current,date:asOf},'arbitrary'),null);
 const incomplete={...current,metrics:{...current.metrics,return20d:{value:null,reason:'missing_close'}}};
 assert.match(historicalComparisons(h,asOf,incomplete)[0].message,/insufficient/);
});

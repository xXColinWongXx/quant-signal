import assert from 'node:assert/strict';
import test from 'node:test';
import { guidedAnalysis } from '../src/lib/education/guided-analysis.ts';
import { calculateMetrics } from '../src/lib/metrics/index.ts';
import { classifyAnomalies } from '../src/lib/anomalies/index.ts';
const date='2026-11-06';
const value=value=>({value,reason:null});
const missing={value:null,reason:'insufficient_history'};
function input(measurements={},config={}) {
 return {symbol:'AAA',metrics:{...calculateMetrics([],null),asOf:date,return1d:value(-0.03),return5d:value(0.02),return20d:value(0.08),relativeVolume:value(1.1),volatility20d:value(.25),sma20:value(100),sma50:value(95)},snapshot:classifyAnomalies({returnZScore:value(0),relativeVolume:value(1.1),volumeZScore:value(0),volatilityPercentile:value(50),...measurements},date,config),quote:{price:105,previousClose:108,asOf:date}};
}
const step=(result,id)=>result.steps.find(s=>s.category===id);
for(const [direction,ret,z] of [['rose',.04,3],['fell',-.04,-3]])test(`large ${direction} movement uses engine and actual return`,()=>{
 const data=input({returnZScore:value(z)});data.metrics.return1d=value(ret);
 const result=guidedAnalysis(data);assert.match(result.summary,new RegExp(direction));assert.match(step(result,'unusualness').explanation,/met QuantSignal/);assert.match(step(result,'reasons').explanation,/Large Price Move/);
});
test('z-score sign never determines price direction; custom threshold remains authoritative',()=>{
 const data=input({returnZScore:value(3)},{returnZThreshold:4});
 const result=guidedAnalysis(data);assert.match(result.summary,/fell/);assert.match(step(result,'unusualness').explanation,/did not meet/);assert.doesNotMatch(result.summary,/return met/);
});
test('high volume and multiple engine reasons are preserved without trade-intent claims',()=>{
 const data=input({relativeVolume:value(3),volumeZScore:value(4),returnZScore:value(3)});data.metrics.relativeVolume=value(3);
 const result=guidedAnalysis(data);for(const label of data.snapshot.reasons.map(r=>r.label))assert.ok(step(result,'reasons').explanation.includes(label));
 assert.match(step(result,'volume').explanation,/3.00 times/);assert.match(step(result,'volume').explanation,/does not identify trade intent/);
});
test('non-triggering volume and volatility do not claim a typical distribution',()=>{
 const result=guidedAnalysis(input());assert.match(step(result,'volume').explanation,/Neither configured/);assert.match(step(result,'volatility').explanation,/did not meet/);assert.match(step(result,'reasons').explanation,/No configured/);
 assert.doesNotMatch(JSON.stringify(result),/fairly typical|normal volume|strong buy|bearish|bullish|likely to rise|should rebound|smart money/i);
});
test('high volatility requires the existing rule, not an absolute volatility cutoff',()=>{
 const data=input({volatilityPercentile:value(90)});const result=guidedAnalysis(data);assert.match(step(result,'volatility').explanation,/elevated relative/);
 const custom=guidedAnalysis(input({volatilityPercentile:value(90)},{volatilityPercentileThreshold:95}));assert.match(step(custom,'volatility').explanation,/did not meet/);
});
for(const [price,pattern] of [[105,/above both/],[90,/below both/],[97,/below.*20.*above.*50/],[100,/equal to.*20/]])test(`SMA relationship at ${price} is literal`,()=>{
 const data=input();data.quote.price=price;assert.match(step(guidedAnalysis(data),'trend').explanation,pattern);
});
test('quote and anomaly date mismatches prevent combined claims',()=>{
 const data=input({returnZScore:value(4)});data.snapshot.asOf='2026-11-05';data.quote.asOf='2026-11-05';
 const result=guidedAnalysis(data);assert.match(step(result,'unusualness').explanation,/unavailable/);assert.match(step(result,'trend').explanation,/comparison is unavailable/);assert.doesNotMatch(result.summary,/above both|return met/);
});
test('insufficient history and non-finite values remain unknown, never normal',()=>{
 const data=input({returnZScore:missing,relativeVolume:missing,volumeZScore:missing,volatilityPercentile:missing});data.metrics=calculateMetrics([],null);data.quote=null;
 const result=guidedAnalysis(data);assert.match(step(result,'reasons').explanation,/incomplete/);assert.equal(result.steps.flatMap(s=>s.evidence).length,0);
 assert.doesNotMatch(JSON.stringify(result),/undefined|NaN|Infinity|normal activity/);
 data.metrics.asOf=date;data.metrics.return1d=value(Infinity);assert.match(guidedAnalysis(data).summary,/unavailable/);
});
test('partial triggered checks retain reasons and acknowledge missing checks',()=>{
 const result=guidedAnalysis(input({returnZScore:value(3),volumeZScore:missing}));assert.match(step(result,'reasons').explanation,/Large Price Move/);assert.match(step(result,'reasons').explanation,/Other checks remain unavailable/);
});
test('stale data is dated and inputs are unchanged; output is deterministic',()=>{
 const data=input();data.freshness={status:'stale',lastSuccess:null,latestSession:date};const before=structuredClone(data);
 const result=guidedAnalysis(data);assert.match(result.notice,/stale/);assert.equal(result.asOf,date);assert.deepEqual(data,before);assert.deepEqual(guidedAnalysis(data),result);
});
test('zero return, volume and volatility are valid evidence',()=>{
 const data=input({relativeVolume:value(0),volatilityPercentile:value(0)});data.metrics.return1d=value(0);data.metrics.relativeVolume=value(0);data.metrics.volatility20d=value(0);
 const result=guidedAnalysis(data);assert.match(result.summary,/unchanged/);assert.ok(step(result,'volume').evidence.some(e=>e.value==='0.00x'));assert.ok(step(result,'volatility').evidence.some(e=>e.value==='0.00%'));
});

test('summary connects opposing daily movement and longer trend without prediction',()=>{
 const data=input();assert.match(guidedAnalysis(data).summary,/Despite this session’s decline.*above both/);
 data.metrics.return1d=value(.03);data.quote.price=90;assert.match(guidedAnalysis(data).summary,/Despite this session’s rise.*below both/);
});

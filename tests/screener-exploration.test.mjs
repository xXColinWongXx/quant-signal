import assert from 'node:assert/strict';import test from 'node:test';
import './helpers/register-tsx.mjs';import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {getUnusualActivity} from '../src/lib/unusual-activity/query.ts';
import {parseScreenerQuery,screenerUrl} from '../src/lib/screener/filters.ts';
import {evaluateStock,evaluateValues,screeningValues,screenRows} from '../src/lib/screener/evaluate.ts';
import {conditionCoverage,removeCondition,metricDistribution,researchPresets,screenerStockHref,screenerReturnHref} from '../src/lib/screener/exploration.ts';
const {ThresholdContext}=await import('../src/components/screener/threshold-context.tsx');
const {default:Page}=await import('../src/app/screener/page.tsx');
const {loadSessionCatalog}=await import('./fixtures/demo-batch.ts');
const h=Array.from({length:110},(_,i)=>({date:new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),close:100+i*.1+Math.sin(i)*3,volume:1000+i*2+(i%17===0?2000:0)}));
const source=async()=>({currency:'USD',source:'demo',history:h,quote:{price:h.at(-1).close,previousClose:h.at(-2).close,asOf:h.at(-1).date}});
const report=await getUnusualActivity([{symbol:'TEST',name:'Test'}],source);const row=report.rows[0];const state=params=>parseScreenerQuery(params).state;
test('compact draft values and canonical row evaluation agree for every operator and condition',()=>{
 const variants=[row,{...row,failed:true},{...row,priceAsOf:'2020-01-01'}, {...row,metrics:{...row.metrics,relativeVolume:{value:null,reason:'missing_volume'}}}];
 for(const r of variants)for(const operator of ['gte','gt','lte','lt'])for(const key of ['return1d','return20d','relVolume','volatility','returnZScore','volumeZScore']){
 const s=state({[key]:'0',[`${key}Op`]:operator,aboveSma20:'false'});assert.deepEqual(evaluateValues(screeningValues(r),s),evaluateStock(r,s));}
 assert.ok(JSON.stringify(screeningValues(row)).length<JSON.stringify(row).length/3);
});
test('independent condition counts overlap and retain missing-data precedence',()=>{
 const missing={...screeningValues(row),symbol:'MISSING',numeric:{...screeningValues(row).numeric,relVolume:null}};
 const s=state({return1d:'1000',relVolume:'2'});assert.equal(evaluateValues(missing,s).status,'unavailable');
 const counts=conditionCoverage([screeningValues(row),missing],s);assert.equal(counts[0].counts.no_match,2);assert.equal(counts[1].counts.unavailable,1);
 const removed=removeCondition(s,'relVolume');assert.ok(!removed.numeric.relVolume);assert.ok(removed.numeric.return1d);assert.ok(s.numeric.relVolume);
});
test('distribution uses display units, actual values, constant ranges and no missing zeros',()=>{
 const base=screeningValues(row);const rows=[base,{...base,symbol:'OUTLIER',numeric:{...base.numeric,return1d:2}},{...base,symbol:'MISSING',numeric:{...base.numeric,return1d:null}},{...base,symbol:'FAILED',failed:true}];
 const dist=metricDistribution(rows,'return1d',state({return1d:'10'}));assert.equal(dist.high,200);assert.equal(dist.points.length,2);assert.equal(dist.missing,1);assert.equal(dist.failed,1);assert.equal(dist.points.find(p=>p.symbol==='OUTLIER').matches,true);
 const constant=metricDistribution([{...base,numeric:{...base.numeric,relVolume:0}}],'relVolume',state({}));assert.equal(constant.low,0);assert.equal(constant.high,0);assert.equal(constant.points.length,1);
});
test('historical screens never substitute older observations, even without active conditions',async()=>{
 const cutoff=h[90].date;const first=await getUnusualActivity([{symbol:'TEST',name:'Test'}],source,{asOf:cutoff,historical:true});
 const altered=async()=>({...await source(),history:h.map((p,i)=>i>90?{...p,close:p.close*100,volume:99999999}:p)});
 const later=await getUnusualActivity([{symbol:'TEST',name:'Test'}],altered,{asOf:cutoff,historical:true});
 const s=state({date:cutoff,return20d:'-100',sort:'return1d'});assert.deepEqual(screenRows(first.rows,s),screenRows(later.rows,s));assert.equal(first.rows[0].freshness,undefined);
 assert.equal(evaluateStock({...first.rows[0],metrics:{...first.rows[0].metrics,asOf:h[89].date}},state({date:cutoff})).status,'unavailable');
});
test('presets are editable standard conditions and navigation preserves filters, sort and date',()=>{
 for(const preset of researchPresets)assert.deepEqual(parseScreenerQuery(preset.params).errors,[]);
 const s=state({relVolume:'2',returnZScore:'-2',returnZScoreOp:'lte',aboveSma20:'false',sort:'return1d',direction:'desc',date:'2026-11-23'});
 const href=new URL(screenerStockHref('NVDA',s),'https://example.test');assert.equal(href.searchParams.get('date'),s.date);assert.equal(screenerReturnHref(href.searchParams.get('screen')),screenerUrl(s)+'#screener-results-heading');
 assert.equal(screenerReturnHref('https://evil.example'),null);assert.equal(screenerReturnHref('return1d=1&return1d=2'),null);assert.equal(screenerReturnHref('date=2026-02-30'),null);
});
test('historical route validates exact selectable dates and keeps filters on session offers',async()=>{
 const catalog=await loadSessionCatalog(),date=catalog.supported.at(-20);
 const output=renderToStaticMarkup(await Page({searchParams:Promise.resolve({date,return20d:'0'})}));assert.match(output,/Historical screening/);assert.ok(output.includes(date));assert.match(output,/Observation on the selected session/);assert.doesNotMatch(output,/Refreshes are within/);
 const bad=renderToStaticMarkup(await Page({searchParams:Promise.resolve({date:'2030-01-01',relVolume:'2'})}));assert.match(bad,/Session not available/);assert.match(bad,/href="\/screener\?relVolume=2"/);assert.doesNotMatch(bad,/Matches \(/);
});
test('threshold context labels draft scope and empty or invalid distributions explicitly',()=>{
 const props={rows:[screeningValues(row)],state:state({relVolume:'2'}),metric:'relVolume',onMetric(){},onThreshold(){},invalid:false,dirty:true};
 const html=renderToStaticMarkup(createElement(ThresholdContext,props));assert.match(html,/draft/);assert.match(html,/entire tracked universe/);assert.match(html,/cross-sectional/);assert.match(html,/threshold slider/);assert.match(html,/Inspect distribution values/);
 const invalid=renderToStaticMarkup(createElement(ThresholdContext,{...props,invalid:true}));assert.match(invalid,/Correct invalid conditions/);assert.doesNotMatch(invalid,/class="threshold-line"/);
 const empty=renderToStaticMarkup(createElement(ThresholdContext,{...props,rows:[]}));assert.match(empty,/No evaluable values/);
});

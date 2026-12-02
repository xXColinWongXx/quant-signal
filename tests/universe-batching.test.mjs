import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import * as schema from '../src/db/schema.ts';
import {marketRepository} from '../src/lib/market-data/repository.ts';
import {readPriceBatch} from '../src/lib/market-data/batch.ts';
import {readPrices} from '../src/lib/market-data/read.ts';
import {supportedSymbols,universeBySector} from '../src/lib/stocks/universe.ts';
import {calculateMetrics} from '../src/lib/metrics/index.ts';
import {calculateAnomalies} from '../src/lib/anomalies/index.ts';
test('curated configuration has 50 unique names across 11 sectors and retains the bootstrap universe',()=>{
 assert.equal(supportedSymbols.length,50);assert.equal(new Set(supportedSymbols).size,50);
 assert.equal(Object.keys(universeBySector).length,11);
 for(const symbol of ['AAPL','AMZN','AMD','BRK.B','GOOGL','JPM','META','MSFT','NFLX','NVDA','TSLA','V']) assert.ok(supportedSymbols.includes(symbol));
 assert.ok(Object.isFrozen(supportedSymbols));
});
test('real bulk SQL reads preserve single-symbol prices, nulls, freshness and analytics with three queries',async t=>{
 const pg=new PGlite();t.after(()=>pg.close());
 for(const file of ['0000_initial_schema.sql','0001_better_auth.sql','0002_amused_purple_man.sql'])await pg.exec(await readFile(new URL('../drizzle/'+file,import.meta.url),'utf8'));
 let queries=0;const db=drizzle(pg,{schema,logger:{logQuery(){queries++;}}});const repo=marketRepository(db);
 const now=new Date('2026-10-21T12:00:00Z');
 await db.insert(schema.stocks).values(supportedSymbols.map(symbol=>({symbol,companyName:symbol,providerSymbol:symbol,exchange:'NASDAQ',mic:'XNAS',currency:'USD',timezone:'America/New_York',referenceUpdatedAt:now})));
 const history=Array.from({length:100},(_,i)=>({date:new Date(Date.UTC(2026,6,i+1)).toISOString().slice(0,10),open:100,high:110,low:90,close:100+Math.sin(i),volume:1000+i}));
 for(const symbol of supportedSymbols.slice(0,49))await db.insert(schema.dailyPrices).values(history.map((bar,i)=>({...bar,symbol,source:"twelve-data",adjustment:"splits",fetchedAt:now,close:symbol==='AAPL'&&i===99?null:bar.close})));
 queries=0;const references=repo.references(supportedSymbols);const batch=await readPriceBatch(repo,supportedSymbols,references,now);
 assert.equal(queries,3);assert.equal(batch.size,50);
 for(const symbol of supportedSymbols){const single=await readPrices(repo,symbol,now);assert.deepEqual(batch.get(symbol).value,single);const asOf=single.history.at(-1)?.date??null;assert.deepEqual(calculateMetrics(batch.get(symbol).value.history,asOf),calculateMetrics(single.history,asOf));assert.deepEqual(calculateAnomalies(batch.get(symbol).value.history,asOf),calculateAnomalies(single.history,asOf));}
 assert.equal(batch.get('AAPL').value.quote,null);
 assert.equal(batch.get(supportedSymbols.at(-1)).value.freshness.status,'unavailable');
});
test('bulk storage failure retains independent symbol success/error states',async()=>{
 const repo={histories:async()=>{throw Error('bulk');},states:async()=>[],reference:async()=>null,state:async()=>null,history:async symbol=>{if(symbol==='BAD')throw Error('failed');return [];}};
 const result=await readPriceBatch(repo,['OK','BAD'],new Map());
 assert.equal(result.get('OK').status,'fulfilled');assert.equal(result.get('BAD').status,'rejected');
});

test('discovery starts reference, history and state reads concurrently',async()=>{
 const started=[];let resolveReferences,resolveHistory,resolveStates;
 const references=new Promise(resolve=>{resolveReferences=resolve;});
 const history=new Promise(resolve=>{resolveHistory=resolve;});
 const states=new Promise(resolve=>{resolveStates=resolve;});
 const repo={
  recentHistories:()=>{started.push('history');return history;},
  states:()=>{started.push('states');return states;},
 };
 started.push('references');
 const result=readPriceBatch(repo,['AAPL'],references,new Date('2026-11-07T12:00:00Z'),81);
 assert.deepEqual(started,['references','history','states']);
 resolveReferences(new Map());resolveHistory([]);resolveStates([]);
 assert.equal((await result).get('AAPL').status,'fulfilled');
});

test('bounded discovery SQL preserves complete reports, rankings and filters without dropping null sessions', async t => {
 const {activityHistoryDepth}=await import('../src/lib/market-data/batch.ts');
 const {getUnusualActivity}=await import('../src/lib/unusual-activity/query.ts');
 const {screenRows}=await import('../src/lib/screener/evaluate.ts');
 const {parseScreenerQuery}=await import('../src/lib/screener/filters.ts');
 const pg=new PGlite();t.after(()=>pg.close());
 for(const file of ['0000_initial_schema.sql','0001_better_auth.sql','0002_amused_purple_man.sql'])await pg.exec(await readFile(new URL('../drizzle/'+file,import.meta.url),'utf8'));
 let queries=0;const db=drizzle(pg,{schema,logger:{logQuery(){queries++;}}});const repo=marketRepository(db);
 const symbols=['NORMAL','NULL_CLOSE','NULL_VOLUME','SHORT','EMPTY','CONSTANT','STALE','FAILED'];
 const now=new Date('2026-11-04T12:00:00Z');
 await db.insert(schema.stocks).values(symbols.map(symbol=>({symbol,companyName:symbol,providerSymbol:symbol,exchange:'NASDAQ',mic:'XNAS',currency:'USD',timezone:'America/New_York',referenceUpdatedAt:now})));
 const history=Array.from({length:400},(_,i)=>({date:new Date(Date.UTC(2025,9,i+1)).toISOString().slice(0,10),open:100,high:120,low:90,close:100+Math.sin(i),volume:1000+i}));
 for(const symbol of symbols) {
  const bars=symbol==='EMPTY'?[]:symbol==='SHORT'?history.slice(-20):history;
  if(bars.length)await db.insert(schema.dailyPrices).values(bars.map((bar,i)=>({...bar,symbol,source:'twelve-data',adjustment:'splits',fetchedAt:now,close:symbol==='NULL_CLOSE'&&i===bars.length-1?null:symbol==='CONSTANT'?100:bar.close,volume:symbol==='NULL_VOLUME'&&i===bars.length-10?null:bar.volume})));
  await db.insert(schema.marketRefresh).values({symbol,succeededAt:symbol==='STALE'?new Date('2026-10-01'):now,errorCode:symbol==='FAILED'?'network':null});
 }
 const refs=repo.references(symbols);const full=await readPriceBatch(repo,symbols,refs,now);
 queries=0;const boundedRefs=repo.references(symbols);const bounded=await readPriceBatch(repo,symbols,boundedRefs,now,activityHistoryDepth);
 assert.equal(queries,3);assert.equal(activityHistoryDepth,81);
 for(const symbol of symbols){const a=full.get(symbol).value,b=bounded.get(symbol).value;assert.deepEqual(b,{...a,history:a.history.slice(-activityHistoryDepth)});}
 const universe=symbols.map(symbol=>({symbol,name:symbol}));
 const fullReport=await getUnusualActivity(universe,async symbol=>full.get(symbol).value);
 const boundedReport=await getUnusualActivity(universe,async symbol=>bounded.get(symbol).value);
 assert.deepEqual(boundedReport,fullReport);
 queries=0;
 const briefRefs=await repo.references(symbols);
 const briefBatch=await readPriceBatch(repo,symbols,briefRefs,now,activityHistoryDepth+1);
 assert.equal(queries,3);
 const briefReport=await getUnusualActivity(universe,async symbol=>briefBatch.get(symbol).value,{brief:true});
 const fullBrief=await getUnusualActivity(universe,async symbol=>full.get(symbol).value,{brief:true});
 assert.deepEqual(briefReport,fullBrief);

 for(const params of [{},{return20d:'1',relVolume:'1'},{returnZScore:'-1',returnZScoreOp:'lt'},{sort:'volatility',direction:'desc'}]){
  const {state}=parseScreenerQuery(params);assert.deepEqual(screenRows(boundedReport.rows,state),screenRows(fullReport.rows,state));
 }
 assert.deepEqual(await repo.recentHistories([],81),[]);
 await assert.rejects(repo.recentHistories(symbols,0),RangeError);
});

test('bounded bulk failure preserves independent per-symbol fallback and error states',async()=>{
 const repo={recentHistories:async()=>{throw Error('bulk');},states:async()=>[],reference:async()=>null,state:async()=>null,history:async symbol=>{if(symbol==='BAD')throw Error('failed');return [];}};
 const result=await readPriceBatch(repo,['OK','BAD'],new Map(),new Date(),81);
 assert.equal(result.get('OK').status,'fulfilled');assert.equal(result.get('BAD').status,'rejected');
});

test('historical SQL: bounded tails stop at the session and coverage counts valid closes per date', async t => {
 const {activityHistoryDepth}=await import('../src/lib/market-data/batch.ts');
 const {getUnusualActivity}=await import('../src/lib/unusual-activity/query.ts');
 const {sessionCatalog}=await import('../src/lib/market-data/sessions.ts');
 const pg=new PGlite();t.after(()=>pg.close());
 for(const file of ['0000_initial_schema.sql','0001_better_auth.sql','0002_amused_purple_man.sql'])await pg.exec(await readFile(new URL('../drizzle/'+file,import.meta.url),'utf8'));
 let queries=0;const db=drizzle(pg,{schema,logger:{logQuery(){queries++;}}});const repo=marketRepository(db);
 const symbols=['AAA','BBB','CCC'];const now=new Date('2026-11-30T12:00:00Z');
 await db.insert(schema.stocks).values(symbols.map(symbol=>({symbol,companyName:symbol,providerSymbol:symbol,exchange:'NASDAQ',mic:'XNAS',currency:'USD',timezone:'America/New_York',referenceUpdatedAt:now})));
 const dates=[];for(const d=new Date('2026-04-01T00:00:00Z');dates.length<160;d.setUTCDate(d.getUTCDate()+1))if(d.getUTCDay()%6)dates.push(d.toISOString().slice(0,10));
 for(const [s,symbol] of symbols.entries())await db.insert(schema.dailyPrices).values(dates
  .filter((date,i)=>!(symbol==='CCC'&&i>=150)) // CCC stops early: partial coverage on the final dates
  .map((date,i)=>({symbol,date,open:100,high:110,low:90,close:symbol==='BBB'&&i===120?null:100+s+Math.sin(i),volume:1000+i,source:'twelve-data',adjustment:'splits',fetchedAt:now})));
 const session=dates[130];
 queries=0;
 const bounded=await readPriceBatch(repo,symbols,repo.references(symbols),now,activityHistoryDepth+1,session);
 assert.equal(queries,3,'the historical read is still three queries for the universe');
 for(const symbol of symbols){const history=bounded.get(symbol).value.history;assert.equal(history.length,activityHistoryDepth+1);assert.equal(history.at(-1).date,session);assert.ok(history.every(point=>point.date<=session));}
 // The bounded historical read and the full-history read give identical point-in-time reports.
 const full=await readPriceBatch(repo,symbols,repo.references(symbols),now);
 const universe=symbols.map(symbol=>({symbol,name:symbol}));
 const options={brief:true,asOf:session,historical:true};
 assert.deepEqual(await getUnusualActivity(universe,async symbol=>bounded.get(symbol).value,options),await getUnusualActivity(universe,async symbol=>full.get(symbol).value,options));
 const coverage=await repo.sessionCoverage(symbols);
 assert.equal(coverage.length,dates.length);
 assert.deepEqual(coverage.find(row=>row.date===dates[120]),{date:dates[120],covered:2},'a null close is not coverage');
 assert.deepEqual(coverage.at(-1),{date:dates.at(-1),covered:2});
 const catalog=sessionCatalog(coverage,3,activityHistoryDepth+1);
 assert.equal(catalog.sessions.length,dates.length);assert.equal(catalog.earliest,dates[activityHistoryDepth]);assert.equal(catalog.latest,dates.at(-1));
 assert.deepEqual(await repo.sessionCoverage([]),[]);
});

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
 queries=0;const references=await repo.references(supportedSymbols);const batch=await readPriceBatch(repo,supportedSymbols,references,now);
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

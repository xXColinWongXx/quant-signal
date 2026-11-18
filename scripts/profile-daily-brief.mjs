/** Read-only baseline/brief comparison; run without concurrent ingestion. */
import env from '@next/env';
import postgres from 'postgres';
import {drizzle} from 'drizzle-orm/postgres-js';
import assert from 'node:assert/strict';
import * as schema from '../src/db/schema.ts';
import {marketRepository} from '../src/lib/market-data/repository.ts';
import {readPriceBatch,activityHistoryDepth} from '../src/lib/market-data/batch.ts';
import {supportedSymbols} from '../src/lib/stocks/universe.ts';
import {getUnusualActivity} from '../src/lib/unusual-activity/query.ts';
import {compareSessions} from '../src/lib/daily-brief/compare.ts';
env.loadEnvConfig(process.cwd());
const client=postgres(process.env.DATABASE_URL,{max:5,connect_timeout:10});
try {
 let queries=0;const repository=marketRepository(drizzle(client,{schema,logger:{logQuery(){queries++;}}}));
 const now=new Date();
 for(let round=0;round<3;round++) {
  let baseline;
  for(const brief of [false,true]) {
   queries=0;const start=performance.now();const refsPromise=repository.references(supportedSymbols);
   const batch=await readPriceBatch(repository,supportedSymbols,refsPromise,now,activityHistoryDepth+(brief?1:0));
   const refs=await refsPromise;const loaded=performance.now();
   const universe=supportedSymbols.map(symbol=>({symbol,name:refs.get(symbol)?.name??symbol}));
   const report=await getUnusualActivity(universe,async symbol=>{const result=batch.get(symbol);if(result.status!=='fulfilled')throw Error('unavailable');return result.value;},{brief});
   const end=performance.now();const {brief:comparison,...current}=report;
   if(!brief)baseline=current;else assert.deepEqual(current,baseline);
   console.log(JSON.stringify({round,brief,symbols:universe.length,queries,rows:[...batch.values()].reduce((n,r)=>n+(r.status==='fulfilled'?r.value.history.length:0),0),loadMs:loaded-start,computeMs:end-loaded,totalMs:end-start,session:comparison?.session,previous:comparison?.previousSession}));
   if(brief){
    const rows=report.rows.flatMap(row=>[row,{...row,symbol:row.symbol+'-copy'}]);
    const histories=new Map(rows.map(row=>{const result=batch.get(row.symbol.replace('-copy',''));return [row.symbol,result.status==='fulfilled'?result.value.history:[]];}));
    const t=performance.now();compareSessions(rows,histories);console.log(JSON.stringify({round,syntheticSymbols:100,priorComparisonMs:performance.now()-t}));
   }
  }
 }
}catch{console.error('Profiling failed or current-state outputs differ; details withheld.');process.exitCode=1;}finally{await client.end({timeout:5});}

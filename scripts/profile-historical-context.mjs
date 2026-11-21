/** Read-only stored-data profile. Does not ingest, mutate, or call a provider. */
import env from '@next/env';import postgres from 'postgres';import {drizzle} from 'drizzle-orm/postgres-js';
import * as schema from '../src/db/schema.ts';import {marketRepository} from '../src/lib/market-data/repository.ts';import {readPrices} from '../src/lib/market-data/read.ts';import {historicalContext} from '../src/lib/historical-context/index.ts';
env.loadEnvConfig(process.cwd());const client=postgres(process.env.DATABASE_URL,{max:3,connect_timeout:10});
try {let queries=0;const repository=marketRepository(drizzle(client,{schema,logger:{logQuery(){queries++;}}}));
 for(const symbol of ['AMD','KO','WMT']) {queries=0;const start=performance.now();const data=await readPrices(repository,symbol);const loadMs=performance.now()-start;
 const timings=[];let report;for(let i=0;i<3;i++){const t=performance.now();report=historicalContext(data.history,data.history.at(-1)?.date??null);timings.push(performance.now()-t);}
 console.log(JSON.stringify({symbol,queries,loadMs,observations:data.history.length,computeMs:timings,asOf:report.asOf,matches:report.events.length,criteria:report.criteria,counts:Object.fromEntries([1,5,20].map(n=>[n,report.summaries[n].count]))}));
 }
}catch{console.error('Historical profile failed; details withheld.');process.exitCode=1;}finally{await client.end({timeout:5});}

/** Read-only profiling. No provider requests, writes, or cross-request cache. */
import env from '@next/env';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import assert from 'node:assert/strict';
import * as schema from '../src/db/schema.ts';
import { marketRepository } from '../src/lib/market-data/repository.ts';
import { readPriceBatch, activityHistoryDepth } from '../src/lib/market-data/batch.ts';
import { supportedSymbols } from '../src/lib/stocks/universe.ts';
import { calculateMetrics } from '../src/lib/metrics/index.ts';
import { calculateAnomalies } from '../src/lib/anomalies/index.ts';
import { sparklineHistory } from '../src/lib/market-data/chart-history.ts';
import { getUnusualActivity } from '../src/lib/unusual-activity/query.ts';
import { parseScreenerQuery } from '../src/lib/screener/filters.ts';
import { screenRows } from '../src/lib/screener/evaluate.ts';

env.loadEnvConfig(process.cwd());
const client = postgres(process.env.DATABASE_URL, { max: 5, connect_timeout: 10 });
try {
 const repository = marketRepository(drizzle(client, { schema }));
 const now = new Date();
 for (let round = 0; round < 3; round++) {
  let fullReport;
  for (const mode of ['full', 'bounded']) {
   const queries = [];
   const timed = new Proxy(repository, { get(target, key) {
    const fn = target[key];
    return typeof fn !== 'function' ? fn : async (...args) => {
     const start = performance.now(); const result = await fn(...args);
     queries.push({ method: key, ms: +(performance.now()-start).toFixed(2), rows: Array.isArray(result) ? result.length : result instanceof Map ? result.size : 1 });
     return result;
    };
   }});
   const start = performance.now();
   const referencesPromise = timed.references(supportedSymbols);
   const pricesPromise = readPriceBatch(timed, supportedSymbols, referencesPromise, now, mode === 'bounded' ? activityHistoryDepth : undefined);
   const [references, prices] = await Promise.all([referencesPromise, pricesPromise]);
   const loadMs = performance.now()-start;
   const universe = supportedSymbols.map(symbol => ({ symbol, name: references.get(symbol)?.name ?? 'Reference metadata unavailable' }));
   const reportStart = performance.now();
   const report = await getUnusualActivity(universe, async symbol => {
    const result = prices.get(symbol);
    if (result?.status !== 'fulfilled') throw Error('Stored prices unavailable');
    return result.value;
   });
   const reportMs = performance.now()-reportStart;
   const screener = [];
   for (const [name, params] of Object.entries({
    initial: {},
    filtered: {return20d:'10',relVolume:'1'},
    sorted: {sort:'return20d',direction:'desc'},
   })) {
    const parseStart = performance.now();
    const { state } = parseScreenerQuery(params);
    const parseMs = performance.now()-parseStart;
    const filterStart = performance.now(); const result = screenRows(report.rows,state); const filterMs = performance.now()-filterStart;
    screener.push({name,parseMs,filterMs,matches:result.matches.length});
   }
   // Separate breakdown pass, excluded from data/report wall time above.
   let metricsMs=0, anomaliesMs=0, sparklineMs=0;
   for (const result of prices.values()) {
    if (result.status !== 'fulfilled') continue;
    const h=result.value.history, asOf=h.at(-1)?.date??null;
    let t=performance.now();calculateMetrics(h,asOf);metricsMs+=performance.now()-t;
    t=performance.now();calculateAnomalies(h,asOf);anomaliesMs+=performance.now()-t;
    t=performance.now();sparklineHistory(h);sparklineMs+=performance.now()-t;
   }
   if (mode === 'full') fullReport = report;
   else {
    assert.deepEqual(report,fullReport);
    for (const params of [{},{return20d:'10',relVolume:'1'},{sort:'return20d',direction:'desc'}]) {
     const {state}=parseScreenerQuery(params);
     assert.deepEqual(screenRows(report.rows,state),screenRows(fullReport.rows,state));
    }
   }
   console.log(JSON.stringify({round,mode,symbols:report.rows.length,queries,loadMs,reportMs,dataTotalMs:loadMs+reportMs,metricsMs,anomaliesMs,sparklineMs,screener,equivalent:mode==='bounded'}));
  }
 }
} catch { console.error('Profiling failed or outputs differed; credentials and database error details withheld.'); process.exitCode=1; }
finally { await client.end({timeout:5}); }

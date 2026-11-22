import assert from 'node:assert/strict';import test from 'node:test';import {readFileSync} from 'node:fs';
const workflow=readFileSync(new URL('../.github/workflows/market-sync.yml',import.meta.url),'utf8');
test('scheduled runner uses the normal command with nonzero pipeline failures and serialization',()=>{
 assert.match(workflow,/cron: '23 7 \* \* 2-6'/);assert.match(workflow,/workflow_dispatch:/);assert.match(workflow,/cancel-in-progress: false/);assert.match(workflow,/set -euo pipefail/);assert.match(workflow,/pnpm market:sync 2>&1/);assert.doesNotMatch(workflow,/--reconcile|continue-on-error|pull_request:/);assert.match(workflow,/node-version-file: .nvmrc/);assert.match(workflow,/install --frozen-lockfile/);assert.match(workflow,/secrets.DATABASE_URL/);assert.match(workflow,/secrets.TWELVE_DATA_API_KEY/);
});
test('UTC schedule reaches preceding weekday cutoff in both US clock regimes',async()=>{
 const {completedThrough}=await import('../src/lib/market-data/ingest.ts');
 for(const [run,expected] of [['2026-11-21T07:23:00Z','2026-11-20'],['2026-07-18T07:23:00Z','2026-07-17'],['2026-11-24T07:23:00Z','2026-11-23']])assert.equal(completedThrough(new Date(run)),expected);
});

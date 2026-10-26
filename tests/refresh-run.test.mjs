import assert from 'node:assert/strict';
import test from 'node:test';
import { requestGate, refreshSummary } from '../src/lib/market-data/refresh-run.ts';
import { twelveData } from '../src/lib/market-data/twelve-data.ts';
test('only updated or cached coverage of every symbol is a complete run', () => {
 assert.equal(refreshSummary(2,[{status:'updated'},{status:'cached'}]).complete,true);
 for(const status of ['busy','failed']) assert.equal(refreshSummary(2,[{status:'updated'},{status}]).complete,false);
 assert.deepEqual(refreshSummary(2,[{status:'updated'}]),{updated:1,cached:0,busy:0,failed:0,unattempted:1,complete:false});
});
test('pacing renews ownership after waiting and stops on lost ownership', async () => {
 let time=0, renewals=0; const waits=[];
 const gate=requestGate(async()=>{renewals++; if(renewals===3)throw Error('lost');},{now:()=>time,sleep:async ms=>{waits.push(ms);time+=ms;}});
 await gate(); time+=1000; await gate(); await assert.rejects(gate(),/lost/);
 assert.deepEqual(waits,[7000,8000]); assert.equal(renewals,3);
});
test('network timeout is created only after the request gate completes', async () => {
 let gated=false;
 const timeout=AbortSignal.timeout;
 const created=[];
 AbortSignal.timeout=ms=>{created.push({ms,gated});return timeout(ms);};
 try {
  const provider=twelveData('test',async (_url,init)=>{assert.equal(init.signal.aborted,false); return Response.json({data:[]});},async()=>{gated=true;});
  await assert.rejects(provider.reference('TEST'));
  assert.deepEqual(created,[{ms:20000,gated:true}]);
 } finally {AbortSignal.timeout=timeout;}
});

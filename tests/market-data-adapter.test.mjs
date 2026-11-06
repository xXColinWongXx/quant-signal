import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeBars, twelveData } from '../src/lib/market-data/twelve-data.ts';
const bar = (datetime, volume='0') => ({ datetime,open:'10',high:'12',low:'9',close:'11',volume });
test('normalization sorts without mutation and distinguishes zero from missing volume',()=>{
 const input=[bar('2026-01-05',null),bar('2026-01-02')];const copy=structuredClone(input);
 const rows=normalizeBars(input,'2026-01-01','2026-01-06');
 assert.equal(rows[0].volume,0);assert.equal(rows[1].volume,null);assert.deepEqual(input,copy);
});
test('normalization rejects duplicate/impossible/out-of-range dates and malformed OHLCV',()=>{
 for(const rows of [[bar('2026-02-30')],[bar('2026-01-02'),bar('2026-01-02')],[bar('2027-01-01')],[{...bar('2026-01-02'),close:'Infinity'}],[{...bar('2026-01-02'),close:'13'}],[bar('2026-01-02','-1')]]) assert.throws(()=>normalizeBars(rows,'2026-01-01','2026-12-31'));
});
test('provider errors are sanitized including HTTP 200 error envelopes',async()=>{
 for(const [status,body,expected] of [[200,{status:'error',code:429,message:'secret'},'rate_limit'],[403,{message:'secret'},'access'],[200,{status:'error',code:400,message:'secret'},'unavailable']]){
 const provider=twelveData('secret',async()=>new Response(JSON.stringify(body),{status}));
 await assert.rejects(provider.reference('AAPL'),e=>e.code===expected&&!e.message.includes('secret'));
 }
 await assert.rejects(twelveData('secret',async()=>{throw Error('url?apikey=secret')}).reference('AAPL'),e=>e.code==='network'&&!e.message.includes('secret'));
});
test('reference maps a verified US listing and history validates identity',async()=>{
 const provider=twelveData('test',async(url)=> new Response(JSON.stringify(String(url).includes('symbol_search')?{data:[{symbol:'AAPL',instrument_name:'Apple',exchange:'NASDAQ',mic_code:'XNAS',currency:'USD',country:'United States',instrument_type:'Common Stock',exchange_timezone:'America/New_York'}]}:{meta:{symbol:'WRONG',currency:'USD',interval:'1day'},values:[bar('2026-01-02')]})));
 const reference=await provider.reference('AAPL'); assert.equal(reference.name,'Apple');
 await assert.rejects(provider.history(reference,'2026-01-01','2026-01-06'),e=>e.code==='invalid_data');
});
test('daily requests include the final session without accepting later observations',async()=>{
 const reference={symbol:'AAPL',providerSymbol:'AAPL',currency:'USD',mic:'XNAS',timezone:'America/New_York'};
 let returned='2026-11-04';
 const provider=twelveData('test',async url=>{
  const params=new URL(url).searchParams;
  assert.equal(params.get('end_date'),'2026-11-04 23:59:59');
  assert.equal(params.get('start_date'),'2026-10-30');
  return new Response(JSON.stringify({meta:{symbol:'AAPL',currency:'USD',interval:'1day'},values:[bar(returned)]}));
 });
 assert.equal((await provider.history(reference,'2026-10-30','2026-11-04'))[0].date,'2026-11-04');
 returned='2026-11-05';
 await assert.rejects(provider.history(reference,'2026-10-30','2026-11-04'),e=>e.code==='invalid_data');
});

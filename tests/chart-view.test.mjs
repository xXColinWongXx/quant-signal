import assert from 'node:assert/strict';
import test from 'node:test';
import {chartWindow,chartSeries} from '../src/lib/market-data/chart-view.ts';
test('YTD and ALL use actual stored history and never the machine date',()=>{
 const history=[{date:'2024-12-31',close:10},{date:'2025-01-02',close:11},{date:'2025-10-23',close:12}];
 assert.deepEqual(chartWindow(history,'YTD'),history.slice(1));assert.deepEqual(chartWindow(history,'ALL'),history);
 assert.deepEqual(chartWindow([],'YTD'),[]);
});
test('chart series retain missing OHLC and volume without fabricating candles, zeros or extra sessions',()=>{
 const history=[{date:'2026-10-22',open:9,high:12,low:8,close:10,volume:0},{date:'2026-10-23',open:null,high:12,low:8,close:null,volume:null}];
 const before=structuredClone(history);const data=chartSeries(history);
 assert.deepEqual(data.line,[{time:'2026-10-22',value:10},{time:'2026-10-23'}]);
 assert.deepEqual(data.candles[0],{time:'2026-10-22',open:9,high:12,low:8,close:10});assert.deepEqual(data.candles[1],{time:'2026-10-23'});
 assert.equal(data.volume[0].value,0);assert.deepEqual(data.volume[1],{time:'2026-10-23'});assert.deepEqual(history,before);
});
test('close-only histories support lines but not invented candlesticks or volume',()=>{
 const data=chartSeries([{date:'2026-10-23',close:20}]);assert.deepEqual(data.candles,[{time:'2026-10-23'}]);assert.deepEqual(data.volume,[{time:'2026-10-23'}]);
});

test('invalid OHLC is unavailable rather than a fabricated or inverted candle',()=>{
 const invalid=[{date:'2026-10-21',open:9,high:8,low:7,close:10,volume:0},{date:'2026-10-22',open:Infinity,high:12,low:8,close:10,volume:-1},{date:'2026-10-23',close:NaN,volume:Infinity}];
 const series=chartSeries(invalid);assert.ok(series.candles.every(point=>!('open' in point)));assert.deepEqual(series.line.at(-1),{time:'2026-10-23'});assert.deepEqual(series.volume.at(-1),{time:'2026-10-23'});assert.equal(series.volume[0].value,0);
});

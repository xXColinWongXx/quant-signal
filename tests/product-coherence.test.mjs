import assert from 'node:assert/strict';
import test from 'node:test';
import './helpers/register-tsx.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { sessionLabel } from '../src/lib/session-label.ts';
const { MetricGuide } = await import('../src/components/market/metric-guide.tsx');
const { MetricValue, PercentileScale } = await import('../src/components/market/presentation.tsx');
const { MarketDataNotice } = await import('../src/components/market-data-notice.tsx');
const { ActivityReasons } = await import('../src/components/unusual-activity/reasons.tsx');
const render = (component, props={}) => renderToStaticMarkup(createElement(component, props));

test('session labels retain the calendar date and year, rejecting missing or invalid dates', () => {
  assert.equal(sessionLabel('2026-10-23'), 'Fri, Oct 23, 2026');
  assert.equal(sessionLabel('2024-02-29'), 'Thu, Feb 29, 2024');
  for (const value of [null, undefined, '', '2026-02-30', 'bad', '2026-10-23T00:00:00Z']) assert.equal(sessionLabel(value), 'Session unavailable');
});
test('metric help exposes units and historical comparison without adding signals', () => {
  const html = render(MetricGuide);
  assert.match(html, /<details/);
  assert.match(html, /<summary/);
  for (const id of ['returnZScore', 'volumeZScore', 'sma20', 'sma50', 'relativeVolume', 'volatility20d', 'ranking', 'anomaly']) assert.ok(html.includes(`/learn/glossary#${id}`), id);
  assert.match(html, /Learn how these measurements fit together/);
});
test('zero and unavailable returns have no directional styling and percentile is not a score', () => {
  for (const value of [0,null]) assert.doesNotMatch(render(MetricValue,{value,format:'return'}), /text-teal-800|text-red-700/);
  assert.match(render(MetricValue,{value:-.1,format:'return'}), /text-red-700/);
  assert.match(render(PercentileScale,{value:1}), /Percentile · 1.0/);
  assert.doesNotMatch(render(PercentileScale,{value:1}), /1.0th/);
});
test('elapsed freshness warning does not infer a missing trading day or a failed refresh', () => {
  const freshness = {status:'stale',latestSession:'2026-10-23',lastSuccess:'2026-10-23T23:00:00Z',refreshFailed:false};
  const html=render(MarketDataNotice,{freshness});
  assert.match(html,/Fri, Oct 23, 2026/);
  assert.match(html,/later calendar date alone does not mean a trading session is missing/);
  assert.doesNotMatch(html,/update failed/);
  assert.match(render(MarketDataNotice,{freshness:{...freshness,refreshFailed:true}}),/latest update failed/);
});
test('already expanded activity evidence retains actual thresholds without another disclosure', () => {
  const reason={id:'returnZScore',label:'Large Price Move',result:{value:-3,reason:null},threshold:2.5,unit:'σ',absolute:true,baseline:'60 prior daily returns'};
  const html=render(ActivityReasons,{expanded:true,anomalies:{reasons:[reason],rules:[{...reason,status:'triggered'}],evaluatedRules:1}});
  assert.match(html,/Absolute value of -3.00 σ ≥ 2.5 σ/);
  assert.match(html,/60 prior daily returns/);
  assert.doesNotMatch(html,/<details|Activity labels/);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import './helpers/register-tsx.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { directionClass, directionColors } from '../src/lib/semantic-colors.ts';
import { chartSeries } from '../src/lib/market-data/chart-view.ts';
const { MetricValue } = await import('../src/components/market/presentation.tsx');
const render = props => renderToStaticMarkup(createElement(MetricValue, props));
const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');

const luminance = hex => { const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(v => v <= .03928 ? v/12.92 : ((v+.055)/1.055)**2.4); return .2126*r + .7152*g + .0722*b; };
const contrast = (a,b) => { const [x,y] = [luminance(a),luminance(b)].sort((p,q) => q-p); return (x+.05)/(y+.05); };

test('direction class follows the sign and keeps zero, null and non-finite values neutral', () => {
  assert.equal(directionClass(.012), 'value-up');
  assert.equal(directionClass(-.003), 'value-down');
  for (const value of [0, -0, null, undefined, NaN, Infinity]) assert.equal(directionClass(value), '');
});

test('only returns carry direction colour; ratios, z-scores, volatility and percentiles stay neutral', () => {
  assert.match(render({ value: .02, format: 'return' }), /value-up/);
  assert.match(render({ value: -.02, format: 'return' }), /value-down/);
  for (const format of ['ratio','z-score','volatility','percentile','price']) for (const value of [2.5,-2.5]) assert.doesNotMatch(render({ value, format }), /value-up|value-down/, format);
  // The printed sign always travels with the colour, so direction never depends on colour perception.
  assert.match(render({ value: .02, format: 'return' }), />\+2\.00%</);
  assert.match(render({ value: -.02, format: 'return' }), />-2\.00%</);
});

test('CSS tokens mirror the TypeScript palette and meet text contrast on their surface', () => {
  for (const [surface, background] of [['stage','#111111'],['paper','#f2f2ef']]) for (const direction of ['up','down']) {
    const hex = directionColors[surface][direction];
    assert.match(css, new RegExp(`--${direction}-${surface}:${hex};`), `${direction}-${surface}`);
    assert.ok(contrast(hex, background) >= 4.5, `${direction} on ${surface}: ${contrast(hex, background).toFixed(2)}`);
  }
  assert.ok(contrast(directionColors.paper.up, '#e8e8e4') >= 4.5 && contrast(directionColors.paper.down, '#e8e8e4') >= 4.5, 'paper colours stay legible on the row hover shade');
});

test('volume bars take direction from close versus open and stay neutral when either is missing', () => {
  const { volume } = chartSeries([
    { date:'2026-11-24', open:10, high:11, low:9, close:10.5, volume:100 },
    { date:'2026-11-25', open:10, high:11, low:9, close:10, volume:100 },
    { date:'2026-11-26', open:10, high:11, low:9, close:9.5, volume:100 },
    { date:'2026-11-27', open:null, high:null, low:null, close:9.5, volume:100 },
  ]);
  assert.deepEqual(volume.map(bar => bar.color), [directionColors.volume.up, directionColors.volume.up, directionColors.volume.down, directionColors.volume.unknown]);
});

test('the landing stays monochrome: no direction tokens in the Session Archive styles', () => {
  const landing = readFileSync(new URL('../src/components/landing/session-archive/session-archive.module.css', import.meta.url), 'utf8');
  assert.doesNotMatch(landing, /--up|--down|78b69a|d48080|2b6e50|a33f3c/i);
});

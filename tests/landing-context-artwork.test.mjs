import assert from 'node:assert/strict';
import test from 'node:test';
import './helpers/register-tsx.mjs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createObservations, phase, SECURITIES, SESSIONS} from '../src/components/landing/session-archive/context-model.ts';
const {SessionArchive}=await import('../src/components/landing/session-archive/session-archive.tsx');
const {ContextArtwork}=await import('../src/components/landing/session-archive/context-artwork.tsx');
test('illustrative observations retain deterministic unique identities and signed exceptional returns',()=>{
 const points=createObservations();assert.deepEqual(points,createObservations());
 assert.equal(points.length,SECURITIES*SESSIONS);assert.equal(new Set(points.map(p=>p.id)).size,points.length);
 assert.ok(points.every(p=>Number.isFinite(p.z)&&p.raw.every(Number.isFinite)));
 const highlights=points.filter(p=>p.highlight);assert.ok(highlights.length>0&&highlights.length<points.length*.01);
 for(const p of highlights){assert.ok(Math.abs(p.z)>=2);assert.equal(p.highlight,Math.sign(p.value));}
 assert.ok(highlights.some(p=>p.highlight>0));assert.ok(highlights.some(p=>p.highlight<0));
});
test('phase envelopes organize, reveal history, delay color and join continuously across loop',()=>{
 assert.equal(phase(3).organized,0);assert.equal(phase(15).organized,1);
 assert.equal(phase(19).color,0);assert.equal(phase(33).history,1);assert.equal(phase(33).color,1);
 for(let t=29;t<=39;t++) {assert.equal(phase(t).color,1);assert.equal(phase(t).structure,1);}
 assert.equal(phase(29).trace,0);assert.ok(phase(33).trace>1);assert.equal(phase(33).stem,0);assert.equal(phase(36.5).stem,1);
 assert.equal(phase(30).inspection,1);assert.equal(phase(30).trace,0);assert.equal(phase(36.5).marker,0);assert.equal(phase(37.5).marker,1);
 assert.equal(phase(33).focus,1);assert.equal(phase(19).focus,0);
 assert.equal(phase(48).organized,0);assert.equal(phase(48).camera,0);
 for(const key of ['organized','structure','color','camera','release','focus','inspection']) assert.ok(Math.abs(phase(48-.0001)[key]-phase(0)[key])<1e-8);
 for(let t=0;t<48;t+=.05) for(const key of ['organized','structure','color','camera','release','focus','inspection']) assert.ok(Math.abs(phase(t)[key]-phase(t+.05)[key])<.04);
});
test('hero preserves the headline and clean foreground with decorative local artwork and server fallback',()=>{
 const html=renderToStaticMarkup(createElement(SessionArchive));const hero=html.slice(html.indexOf('data-hero'),html.indexOf('id="observation"'));
 assert.match(hero,/aria-hidden="true"/);assert.match(hero,/<canvas/);assert.match(hero,/<svg/);
 assert.doesNotMatch(hero,/<video|hudson|pexels/i);
 assert.match(hero,/<h1[^>]*id="archive-title"[^>]*><span>Market activity\.<\/span><span>In perspective\.<\/span><\/h1>/);
 assert.doesNotMatch(hero,/Illustrative data · not live|Quantitative market activity monitor/);
 assert.match(hero,/<a href="\/market">Explore market activity/);
 assert.equal(renderToStaticMarkup(createElement(ContextArtwork,{motion:true,reduced:false})),renderToStaticMarkup(createElement(ContextArtwork,{motion:false,reduced:true})));
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import './helpers/register-tsx.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
registerHooks({resolve(specifier,context,next){
 if(specifier==='./mutation-form')return {shortCircuit:true,url:'data:text/javascript,export function MutationForm(){return null}; export const inputClass="input";'};
 return next(specifier,context);
}});
const {WatchlistWorkspace}=await import('../src/components/watchlists/workspace.tsx');
const {RecentCloses}=await import('../src/components/watchlists/recent-closes.tsx');
const {watchlistRows}=await import('../src/lib/watchlists/rows.ts');
const {monitoringState}=await import('../src/lib/watchlists/monitoring.ts');
const render=(component,props)=>renderToStaticMarkup(createElement(component,props));
test('monitoring workspace renders empty and deduplicated multi-list states with explicit coverage',async()=>{
 const empty=render(WatchlistWorkspace,{lists:[],rows:[],session:null,previousSession:null});
 assert.match(empty,/Create your first watchlist/);assert.match(empty,/Comparison session unavailable/);
 const rows=await watchlistRows([{symbol:'AAPL',name:'Apple'}],async()=>({currency:'USD',source:'demo',history:[],quote:null}),undefined,[]);
 const lists=[{id:'11111111-1111-4111-8111-111111111111',name:'Research',items:[{symbol:'AAPL',name:'Apple'}]},{id:'22222222-2222-4222-8222-222222222222',name:'Shared',items:[{symbol:'AAPL',name:'Apple'}]}];
 const html=render(WatchlistWorkspace,{lists,rows,session:null,previousSession:null});
 assert.match(html,/1 unique securities/);assert.match(html,/Comparison unavailable/);assert.match(html,/security-level/);assert.match(html,/Data attention/);assert.match(html,/watch=/);assert.match(html,/aria-pressed="true"/);
 assert.equal((html.match(/scope="row"/g)??[]).length,1);
});
test('recent close previews keep missing observations as gaps and preserve research state',()=>{
 const state=monitoringState(new URLSearchParams('activity=cleared&sort=return1d&direction=desc'));
 const html=render(RecentCloses,{symbol:'AAPL',state,points:[{date:'2026-01-01',close:100},{date:'2026-01-02',close:null},{date:'2026-01-03',close:100}]});
 assert.match(html,/2 of 3/);assert.match(html,/Independent scale/);assert.match(html,/2026-01-02 · Unavailable/);assert.match(html,/date=2026-01-03/);assert.match(html,/watch=activity%3Dcleared/);assert.doesNotMatch(html,/<line /);
 assert.match(render(RecentCloses,{symbol:'AAPL',state,points:[]}),/Recent closes unavailable/);
});

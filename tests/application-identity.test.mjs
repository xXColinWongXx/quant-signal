import assert from 'node:assert/strict';
import test from 'node:test';
import {activityMap} from '../src/lib/unusual-activity/activity-map.ts';
import {prioritizeBrief} from '../src/lib/daily-brief/prioritize.ts';
import './helpers/register-tsx.mjs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const {ActivityMap}=await import('../src/components/market/activity-map.tsx');
const {BaselineLab}=await import('../src/components/education/baseline-lab.tsx');
const date='2026-11-23';
const row=(symbol,z,volume,dateValue=date)=>({symbol,name:symbol,failed:false,metrics:{asOf:dateValue,return1d:{value:.01},relativeVolume:{value:volume}},anomalies:{asOf:dateValue,status:'flagged',reasons:[{label:'Large Price Move'}],rules:[{id:'returnZScore',result:{value:z}}]}});
test('activity map excludes missing, failed and mixed-session observations without fake zeros',()=>{
 const rows=[row('A',-8.4,4.2),row('B',0,0),row('C',null,2),row('D',3,null),row('E',2,1,'2026-11-20'),{...row('F',3,2),failed:true},row('G',Infinity,1)];
 const copy=structuredClone(rows);const model=activityMap(rows);
 assert.deepEqual(model.points.map(p=>p.symbol),['A','B']);assert.equal(model.excluded,5);assert.equal(model.xBound,9);assert.equal(model.yBound,5);assert.deepEqual(rows,copy);
});
test('map selection is keyboard accessible and links to actual stock analysis',()=>{
 const html=renderToStaticMarkup(createElement(ActivityMap,{model:activityMap([row('A',3,2)])}));
 assert.match(html,/role="button" tabindex="0"/);assert.match(html,/href="\/stocks\/A"/);assert.match(html,/Large Price Move/);assert.match(html,/Inspect a security/);
 const empty=renderToStaticMarkup(createElement(ActivityMap,{model:activityMap([])}));assert.match(empty,/Activity map unavailable/);assert.doesNotMatch(empty,/NaN|Infinity/);
});
test('extreme persistent evidence precedes modest new flags; ordering does not mutate or reclassify',()=>{
 const entry=(symbol,transition)=>({symbol,name:symbol,transition,added:[],removed:[],currentReasons:['Large Price Move'],previousReasons:[]});
 const brief={session:date,entries:[entry('NEW','new'),entry('OLD','persistent'),entry('CLEARED','cleared')],changes:{returnZScore:[{symbol:'OLD',before:3,after:8}],relativeVolume:[],volatilityPercentile:[],return20d:[]}};
 const rows=[row('NEW',.5,1.7),row('OLD',8,2.4),row('CLEARED',0,1)];const copy=structuredClone({brief,rows});
 const result=prioritizeBrief(brief,3,rows);assert.deepEqual(result.map(x=>x.entry.symbol),['OLD','NEW','CLEARED']);assert.match(result[0].category,/deviation increased/);assert.equal(result[0].entry.transition,'persistent');assert.deepEqual({brief,rows},copy);
});
test('evidence ordering ignores stale-session rows and breaks equal deviations by volume then symbol',()=>{
 const entries=['A','B','C','OLD'].map(symbol=>({symbol,name:symbol,transition:'persistent',added:[],removed:[],currentReasons:[],previousReasons:[]}));
 const brief={session:date,entries,changes:{returnZScore:[],relativeVolume:[],volatilityPercentile:[],return20d:[]}};
 assert.deepEqual(prioritizeBrief(brief,3,[row('A',-3,2),row('B',3,3),row('C',3,3),row('OLD',99,99,'2026-11-20')]).map(x=>x.entry.symbol),['B','C','A']);
});
test('baseline lab teaches with labelled synthetic data and the shared engine',()=>{
 const lab=renderToStaticMarkup(createElement(BaselineLab));assert.match(lab,/type="range"/);assert.match(lab,/3.97σ/);assert.match(lab,/0.99σ/);assert.match(lab,/learn\/glossary#returnZScore/);assert.match(lab,/Synthetic teaching data/);assert.doesNotMatch(lab,/#[0-9a-f]{6}/i,'lab colours come from the design tokens');
});
test('Session Archive landing omits floating captions, links to real destinations and keeps the calculation consistent',async()=>{
 const {SessionArchive}=await import('../src/components/landing/session-archive/session-archive.tsx');
 const html=renderToStaticMarkup(createElement(SessionArchive));
 assert.doesNotMatch(html,/Illustrative data · not live|Synthetic teaching example|Synthetic names &amp; values|Quantitative market activity monitor|Synthetic volume study/);
 for (const href of ['/market','/screener','/watchlist','/learn','/learn/glossary#relativeVolume','/learn#limits']) assert.match(html,new RegExp(`href="${href}"`));
 assert.match(html,/120 ÷ 50 = 2.40×/);assert.match(html,/type="range"[^>]*min="40"[^>]*max="120"/);
 assert.match(html,/role="tablist"/);assert.equal((html.match(/role="tab"/g)||[]).length,4);
 assert.match(html,/<h1[^>]*id="archive-title"[^>]*><span>Market activity\.<\/span><span>In perspective\.<\/span><\/h1>/);
 assert.doesNotMatch(html,/Keep the distinction|From observation to investigation|Synthetic visual study/);
 assert.match(html,/Pause motion/);assert.match(html,/Data is delayed or end-of-day/);
 // The explicitly requested GPU artwork is decorative and confined to the hero.
 const heroStart=html.indexOf('<section class="hero"');
 const heroEnd=html.indexOf('</section>',heroStart)+10;
 assert.equal((html.slice(heroStart,heroEnd).match(/<canvas/g)||[]).length,1);
 assert.doesNotMatch(html.slice(0,heroStart)+html.slice(heroEnd),/<canvas/i);
 assert.doesNotMatch(html,/<em>|NaN|Infinity|institutional|guarantee/i);
 assert.match(html,/How the baseline <\/span>/,'masked lines keep a word boundary for assistive technology');
});

test('filter categories retain inactive inputs in the form and expose tab relationships',async()=>{
 const {FilterGroups}=await import('../src/components/screener/filter-groups.tsx');
 const html=renderToStaticMarkup(createElement(FilterGroups,{groups:[
  {label:'Performance',count:1,content:createElement('input',{name:'return1d',defaultValue:'5'})},
  {label:'Activity',count:1,content:createElement('input',{name:'relVolume',defaultValue:'2'})}
 ]}));
 assert.match(html,/role="tablist"/);assert.match(html,/aria-controls=/);assert.match(html,/role="tabpanel"[^>]*hidden/);
 assert.match(html,/name="return1d" value="5"/);assert.match(html,/name="relVolume" value="2"/);assert.doesNotMatch(html,/disabled/);
});
test('partially evaluated unflagged observations remain explicitly incomplete',()=>{
 const partial=row('PARTIAL',0,1);partial.anomalies.status='unflagged';partial.anomalies.reasons=[];partial.anomalies.evaluatedRules=0;
 const html=renderToStaticMarkup(createElement(ActivityMap,{model:activityMap([partial])}));
 assert.match(html,/some historical checks remain unavailable/);assert.doesNotMatch(html,/No configured condition met/);
});

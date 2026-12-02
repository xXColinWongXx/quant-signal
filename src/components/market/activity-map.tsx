"use client";
import { stockHref } from "@/lib/market-data/sessions";
import { useMarketExploration, ResearchLink as Link } from "@/components/market/exploration";
import { useEffect, useRef, useState } from "react";
import type { activityMap } from "@/lib/unusual-activity/activity-map";
import { sessionLabel } from "@/lib/session-label";
import { directionClass } from "@/lib/semantic-colors";
import { formatActivityValue as format } from "@/lib/unusual-activity/formatting";
export function ActivityMap({model,session}:{model:ReturnType<typeof activityMap>;session?:string|null}) {
 const exploration = useMarketExploration();
 const canvas = useRef<HTMLDivElement>(null);
 const [plotWidth,setPlotWidth]=useState(800);
 useEffect(()=>{const element=canvas.current;if(!element)return;const observer=new ResizeObserver(([entry])=>setPlotWidth(Math.max(300,Math.min(800,entry.contentRect.width))));observer.observe(element);return()=>observer.disconnect();},[]);
 const [symbol,setSymbol]=useState<string|null>(null);
 const selected=model.points.find(p=>p.symbol===symbol)??model.points[0];
 const x=(v:number)=>56+(v+model.xBound)/(2*model.xBound)*(plotWidth-112);
 const y=(v:number)=>300-v/model.yBound*260;
 if(!selected) return <section className="activity-map-empty"><h2>Activity map unavailable</h2><p>No same-session stocks have both return deviation and relative volume. Available rankings and evidence remain below.</p></section>;
 return <section className="activity-map" aria-labelledby="activity-map-heading"><header><div><h2 id="activity-map-heading">Where the session stands out</h2><p>{sessionLabel(model.session)} · {model.points.length} comparable stocks{model.excluded>0?` · ${model.excluded} missing values or another session`:''}</p></div><span className="map-legend"><i/> Flagged by the anomaly engine</span></header>
 <div className="activity-map-body"><div className="map-canvas" ref={canvas}><svg viewBox={`0 0 ${plotWidth} 360`} role="group" aria-label="Return z-score horizontally, relative volume vertically. Select a stock to inspect its evidence.">
 {[0,1,model.yBound].filter((v,i,a)=>a.indexOf(v)===i).map(v=><g key={v}><line x1="56" x2={plotWidth-56} y1={y(v)} y2={y(v)} stroke={v===1?'#777777':'#dcdcd8'} strokeDasharray={v===1?'4 4':undefined}/><text x="44" y={y(v)+4} textAnchor="end">{v}×</text></g>)}
 <line x1={x(0)} x2={x(0)} y1="40" y2="300" stroke="#777777" strokeDasharray="4 4"/>
 {[-model.xBound,0,model.xBound].map(v=><text key={v} x={x(v)} y="323" textAnchor="middle">{v}σ</text>)}
 <text x="56" y="21">Relative volume</text><text x={plotWidth/2} y="350" textAnchor="middle">Return deviation · zero is the prior mean</text>
 {model.points.map(p=><g key={p.symbol}><circle cx={x(p.z)} cy={y(p.volume)} r={p.symbol===selected.symbol?8:5} fill={p.flagged?'#111111':'#f2f2ef'} stroke={p.flagged?'#f2f2ef':'#777777'} strokeWidth="1.5"/><circle role="button" tabIndex={0} aria-pressed={selected.symbol===p.symbol} aria-label={`${p.symbol}: ${p.z.toFixed(2)} sigma, ${p.volume.toFixed(2)} times volume${p.flagged?', flagged':''}`} cx={x(p.z)} cy={y(p.volume)} r="11" fill="transparent" className="map-hit" onClick={()=>setSymbol(p.symbol)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setSymbol(p.symbol);}}}><title>{`${p.symbol} · ${p.z.toFixed(2)}σ · ${p.volume.toFixed(2)}×`}</title></circle></g>)}
 <text x={Math.min(plotWidth-80,Math.max(70,x(selected.z)))} y={Math.max(32,y(selected.volume)-15)} className="selected-map-label">{selected.symbol}</text>
 </svg><p className="map-mobile-scale">Return deviation: −{model.xBound}σ to +{model.xBound}σ · Volume: 0–{model.yBound}×</p><p className="map-caption">Distance from zero describes deviation, not probability. The 1× line marks average volume. Overlapping points can be selected from the stock menu.</p></div>
 <aside className="map-inspection"><label htmlFor="map-security">Inspect a security</label><select id="map-security" value={selected.symbol} onChange={event=>setSymbol(event.target.value)}>{model.points.map(p=><option key={p.symbol} value={p.symbol}>{p.symbol} · {p.name}</option>)}</select><div aria-live="polite"><h3>{selected.symbol}</h3><p>{selected.name}</p><dl><div><dt>1D return</dt><dd className={directionClass(selected.dailyReturn)}>{format(selected.dailyReturn,'return')}</dd></div><div><dt>Return z-score</dt><dd>{format(selected.z,'z-score')}</dd></div><div><dt>Relative volume</dt><dd>{format(selected.volume,'ratio')}</dd></div></dl><p className={selected.flagged?'map-reasons':''}>{selected.flagged?selected.reasons.join(' · '):selected.incomplete?'No flag among available checks; some historical checks remain unavailable.':'No configured condition met. Position on this chart does not itself create an anomaly.'}</p><button type="button" className="map-results-link" onClick={()=>exploration?.update({filter:"all",symbol:selected.symbol,expanded:false})}>Show {selected.symbol} in session results ↓</button><Link href={stockHref(selected.symbol,session)}>Analyze {selected.symbol} →</Link></div><Link className="map-learn" href="/learn#z-scores">How to read deviation</Link></aside></div></section>;
}

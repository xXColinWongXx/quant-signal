"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { zScore } from "@/lib/anomalies/z-scores";
import { demoRelativeVolume, priorVolumes } from "@/components/landing/demo-data";
import { concepts } from "@/lib/education/concepts";

const quiet = Array.from({length:60},(_,i)=>(i%2 ? .5 : -.5));
const variable = quiet.map(value=>value*4);
/** Synthetic teaching only. Actual shared engines calculate the displayed readings. */
export function BaselineLab({ compact=false }: { compact?:boolean }) {
 const id=useId(); const [mode,setMode]=useState<'return'|'volume'>('return');
 const [move,setMove]=useState(2); const [volume,setVolume]=useState(120);
 const ratio=demoRelativeVolume(volume);
 return <section className={`baseline-lab ${compact?'lab-compact':''}`} aria-label="Interactive historical baseline example">
  <header><h2>Same observation. Different context.</h2><span>Synthetic teaching data</span></header>
  <div className="lab-tabs" aria-label="Example concept"><button aria-pressed={mode==='return'} onClick={()=>setMode('return')}>Price movement</button><button aria-pressed={mode==='volume'} onClick={()=>setMode('volume')}>Trading volume</button></div>
  {mode==='return' ? <>
   <div className="lab-observation"><label htmlFor={id+'-return'}>Change the daily return</label><output htmlFor={id+'-return'}>{move>0?'+':''}{move.toFixed(1)}%</output></div>
   <input id={id+'-return'} type="range" min="-4" max="4" step="0.1" value={move} onChange={event=>setMove(Number(event.target.value))}/>
   <div className="lab-comparison">{[{name:'A quieter history',history:quiet},{name:'A more variable history',history:variable}].map(({name,history})=><div key={name}>
    <h3>{name}</h3><svg viewBox="0 0 400 100" role="img" aria-label={`${name}: current return ${move} percent, return z-score ${zScore(move,history).value?.toFixed(2)}`}>
     <line x1="20" x2="380" y1="70" y2="70" stroke="#cad4e1"/>
     {history.map((v,i)=><circle key={i} cx={200+v*42} cy={66-Math.floor(i/2)*1.7} r="1.8" fill="#8296b2"/>)}
     <line x1="200" x2="200" y1="8" y2="77" stroke="#8291a5" strokeDasharray="3 4"/>
     <circle cx={200+move*42} cy="30" r="7" fill="#245cce" stroke="white" strokeWidth="2"/>
     <text x="20" y="94">−4%</text><text x="192" y="94">0</text><text x="350" y="94">+4%</text>
    </svg><p><strong>{zScore(move,history).value?.toFixed(2)}σ</strong> from its prior mean</p>
   </div>)}</div><p className="lab-conclusion">{move===0 ? "At zero, both observations equal their prior mean." : `The same ${Math.abs(move).toFixed(1)}% move is farther from the quieter stock’s usual behavior.`} Gray marks show 60 prior returns; blue is the current observation.</p>
   <Link href="/learn/glossary#returnZScore">Understand return z-score →</Link>
  </> : <>
   <div className="lab-observation"><label htmlFor={id+'-volume'}>Change the current volume</label><output htmlFor={id+'-volume'}>{volume}M shares</output></div>
   <input id={id+'-volume'} type="range" min="0" max="200" step="5" value={volume} onChange={event=>setVolume(Number(event.target.value))}/>
   <svg className="lab-volume" viewBox="0 0 400 180" role="img" aria-label={`${volume} million shares is ${ratio?.toFixed(2)} times the prior average of 50 million`}>
    {priorVolumes.map((v,i)=><rect key={i} x={20+i*14} y={150-v*.6} width="10" height={v*.6} fill="#b8c6d8"/>)}
    <rect x="340" y={150-volume*.6} width="28" height={volume*.6} fill="#245cce"/>
    <line x1="10" x2="385" y1="120" y2="120" stroke="#63768e" strokeDasharray="4 4"/><text x="20" y="110">Prior average · 50M</text><text x="20" y="175">20 prior sessions</text><text x="330" y="175">Current</text>
   </svg><p className="lab-conclusion"><strong>{ratio?.toFixed(2)}× relative volume</strong> · {volume}M divided by the prior 50M average. The current observation is excluded from that baseline.</p><Link href="/learn/glossary#relativeVolume">Understand relative volume →</Link>
  </>}
  {!compact && <p className="lab-limits">{mode==='volume'?concepts.relativeVolume.caveat:concepts.returnZScore.caveat}</p>}
 </section>;
}

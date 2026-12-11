"use client";
import { useEffect, useRef } from "react";
import { createObservations, projectFinal, SESSIONS, FOCAL_SECURITY, FOCAL_SESSION, SECURITIES } from "./context-model";
import { createContextRenderer } from "./context-renderer";
import { directionColors } from "../../../lib/semantic-colors";
import styles from "./session-archive.module.css";

const observations = createObservations();
const contours = observations.filter(o => o.session === 0).map(o => observations.slice(o.id,o.id+SESSIONS).map(point => projectFinal(point).join(",")).join(" "));

const focal = observations[FOCAL_SECURITY*SESSIONS+FOCAL_SESSION];
const focalPoint = projectFinal(focal);
const focalBaseline = projectFinal({...focal,z:0});
const baselineRail = [0,SECURITIES-1].map(security=>projectFinal({...focal,security,z:0}).join(",")).join(" ");

export function ContextArtwork({ motion, reduced }: { motion: boolean; reduced: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const control = useRef<(motion: boolean, reduced: boolean) => void>(() => {});
  useEffect(() => {
    const element=canvas.current!;
    let renderer=createContextRenderer(element);
    let frame=0, elapsed=0, last=0, active=true, onScreen=true;
    let reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let quality=Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1 : 1.5);
    let slow=0;
    const draw=()=> { if(renderer) { renderer.draw(reduce ? 38 : elapsed); element.dataset.ready="true"; } };
    const resize=()=> { const bounds=element.getBoundingClientRect(); renderer?.resize(bounds.width,bounds.height,quality); if(!document.hidden && onScreen) draw(); };
    const tick=(now: number)=> {
      if(last) { const delta=(now-last)/1000; elapsed+=delta; if(delta>.026) slow++; else slow=Math.max(0,slow-1); }
      last=now; draw();
      if(slow>90 && quality>1) { quality=1;slow=0;resize(); }
      frame=requestAnimationFrame(tick);
    };
    const schedule=()=> {
      cancelAnimationFrame(frame);last=0;
      if(!document.hidden && onScreen && renderer) {
        draw(); if(active && !reduce) frame=requestAnimationFrame(tick);
      }
    };
    control.current=(motion,reduced)=> {active=motion;reduce=reduced || matchMedia("(prefers-reduced-motion: reduce)").matches;schedule();};
    const visibility=()=>schedule();
    const observer=new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting && entry.intersectionRatio > 0;schedule();}); observer.observe(element);
    const sizing=new ResizeObserver(resize);sizing.observe(element);
    const lost=(event: Event)=>{event.preventDefault();cancelAnimationFrame(frame);delete element.dataset.ready;renderer?.dispose();renderer=null;};
    const restored=()=>{renderer=createContextRenderer(element);resize();schedule();};
    element.addEventListener("webglcontextlost",lost);element.addEventListener("webglcontextrestored",restored);
    document.addEventListener("visibilitychange",visibility);resize();schedule();
    return ()=> {control.current=()=>{};cancelAnimationFrame(frame);observer.disconnect();sizing.disconnect();document.removeEventListener("visibilitychange",visibility);element.removeEventListener("webglcontextlost",lost);element.removeEventListener("webglcontextrestored",restored);renderer?.dispose();};
  }, []);
  useEffect(()=>control.current(motion,reduced),[motion,reduced]);
  return <div className={styles.contextArtwork} aria-hidden="true">
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={styles.contextFallback}>
      <g fill="none" stroke="#b4b4b1" strokeWidth=".65" opacity=".42">{contours.map((points,i)=><polyline key={i} points={points}/>)}</g>
      <polyline points={baselineRail} fill="none" stroke="#b4b4b1" strokeWidth=".8" opacity=".65"/>
      <polyline points={observations.slice(FOCAL_SECURITY*SESSIONS,focal.id+1).map(o=>projectFinal(o).join(",")).join(" ")} fill="none" stroke="#f0f2ed" strokeWidth="2" opacity="1"/>
      <line x1={focalPoint[0]} y1={focalPoint[1]} x2={focalBaseline[0]} y2={focalBaseline[1]} stroke="#f0f2ed" strokeWidth="2"/>
      <line x1={focalBaseline[0]-5} y1={focalBaseline[1]} x2={focalBaseline[0]+5} y2={focalBaseline[1]} stroke="#f0f2ed" strokeWidth="2"/>
      {observations.filter(o=>o.highlight).map(o=>{const [cx,cy]=projectFinal(o);return <circle key={o.id} cx={cx} cy={cy} r="1.8" fill={o.highlight>0?directionColors.stage.up:directionColors.stage.down}/>;})}
    </svg>
    <canvas ref={canvas}/>
  </div>;
}

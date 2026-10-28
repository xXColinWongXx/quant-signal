"use client";

import Link from "next/link";
import { useState } from "react";
import { Arrow } from "./landing-icons";
import { demoRelativeVolume, priorVolumes } from "./demo-data";

const lessons = [
  { title: "Establish the usual", text: "Start with the 20 sessions before the day you’re studying. Their average gives you a reference point.", detail: "In this example, those 20 sessions average 50 million shares. The current session is left out.", label: "The reference", value: "50", unit: "M", caption: "shares per prior session, on average" },
  { title: "Measure the difference", text: "Divide the current session’s volume by that prior average. You’re comparing this stock with its own history.", detail: "Move the slider. The reference stays fixed while the current volume and relative-volume reading change.", label: "The comparison", value: "", unit: "×", caption: "the prior 20-session average" },
  { title: "Read it in context", text: "More volume means more shares changed hands. Combine that observation with price movement and historical context.", detail: "Volume alone cannot tell you who traded, why they traded, or what the price will do next.", label: "The interpretation", value: "", unit: "", caption: "participation, rather than a price prediction" },
];

export function VolumeStudy() {
  const [current, setCurrent] = useState(120);
  const [step, setStep] = useState(1);
  const [inspection, setInspection] = useState<number | null>(null);
  const ratio = demoRelativeVolume(current)!;
  const lesson = lessons[step];
  const reading = ratio === 1 ? "Typical participation" : ratio > 1 ? "Higher participation" : "Lower participation";
  return <section id="understand" className="qs-volume qs-section" aria-labelledby="volume-heading">
    <div className="qs-section-line"><span className="qs-overline"><i>01</i> Understand the difference</span><span className="qs-example"><span /> Interactive example · synthetic data</span></div>
    <div className="qs-volume-layout">
      <div className="qs-lesson">
        <h2 id="volume-heading">Unusual, compared<br />with <em>what?</em></h2>
        <p className="qs-section-description">A number becomes useful when you know its reference point. Explore relative volume, one of the metrics behind QuantSignal.</p>
        <div className="qs-lesson-steps" aria-label="Explore the relative-volume explanation">
          {lessons.map((item, index) => <button type="button" key={item.title} onClick={() => setStep(index)} aria-pressed={step === index} aria-controls="lesson-detail"><span className="step-number">0{index + 1}</span><span>{item.title}</span><Arrow /></button>)}
        </div>
        <div className="qs-lesson-detail" id="lesson-detail" aria-live="polite"><div key={step} className="qs-detail-enter"><span className="qs-overline">{lesson.label}</span><p>{lesson.text}</p><span className="qs-lesson-footnote">{lesson.detail}</span></div></div>
      </div>
      <div className={`qs-volume-instrument lesson-${step}`}>
        <div className="qs-panel-heading"><div className="qs-security"><div><strong>NVDA</strong><span>NVIDIA · sample data</span></div></div><span className="qs-small-label">20-session baseline</span></div>
        <div className="qs-volume-readout"><div><span className="qs-small-label">Relative volume</span><strong>{ratio.toFixed(1)}<span>×</span></strong></div><div className="qs-reading"><span className="qs-reading-dot" />{reading}<small>{current}M shares / 50M average</small></div></div>
        <div className="qs-volume-chart" aria-label="Synthetic volume observations">
          <div className="qs-chart-reference"><span>50M · prior average</span></div>
          {priorVolumes.map((value, index) => <button key={index} type="button" className={`qs-volume-bar${inspection === index ? " inspected" : ""}`} style={{ height: `${value / 200 * 100}%` }} onFocus={() => setInspection(index)} onBlur={() => setInspection(null)} onMouseEnter={() => setInspection(index)} onMouseLeave={() => setInspection(null)} aria-label={`Prior session ${index + 1}, ${value} million shares`} />)}
          <div className="qs-current-bar" style={{ height: `${current / 200 * 100}%` }} aria-hidden="true"><span>{current}M</span></div>
        </div>
        <div className="qs-chart-caption"><span>{inspection === null ? "20 prior sessions" : `Session ${inspection + 1} · ${priorVolumes[inspection]}M shares`}</span><span>Current session</span></div>
        <div className="qs-volume-control"><label htmlFor="current-volume">Change the current volume <output>{current}M <span>shares</span></output></label><input type="range" min="25" max="200" step="5" value={current} onChange={event => setCurrent(Number(event.target.value))} id="current-volume" aria-valuetext={`${current} million shares, ${ratio.toFixed(1)} times prior average`} /><div><span>25M</span><span>Drag to compare</span><span>200M</span></div></div>
        <div className="qs-equation" aria-live="polite"><div className={step === 1 ? "emphasized" : ""}><strong>{current}M</strong><span>Current volume</span></div><span className="qs-math-sign">÷</span><div className={step === 0 ? "emphasized" : ""}><strong>50M</strong><span>Prior average</span></div><span className="qs-math-sign">=</span><div className="qs-equation-result"><strong>{ratio.toFixed(1)}×</strong><span>Relative volume</span></div></div>
        <div className="qs-instrument-insight" aria-live="polite"><span className="qs-insight-rule" /><p>{step === 0 ? "The baseline excludes the current session, so the comparison stays anchored in prior history." : step === 1 ? `${current} million shares is ${ratio.toFixed(1)} times this example’s prior average. A reading of 1.0× would equal that average.` : `${reading}. This describes trading activity; it does not establish a buying or selling recommendation.`}</p></div>
      </div>
    </div>
    <div className="qs-section-end"><span>One metric. A clearer question.</span><Link href="/screener?relVolume=2&sort=relVolume&direction=desc" className="qs-text-link">Screen for relative volume ≥ 2× <Arrow /></Link></div>
  </section>;
}

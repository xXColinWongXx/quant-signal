"use client";
import Link from "next/link";
import { useState } from "react";
import { AccountNav } from "@/components/auth/account-nav";
import { demoRelativeVolume } from "../demo-data";
import { ArchiveField, SessionStrip, VolumeStudy } from "./artwork";
import { Lines } from "./lines";
import { ResearchGallery } from "./research-gallery";
import { useArchiveMotion } from "./use-archive-motion";
import styles from "./session-archive.module.css";

export function SessionArchive() {
  const { root, paused, reduced, toggle } = useArchiveMotion();
  const [current, setCurrent] = useState(120);
  const ratio = demoRelativeVolume(current)?.toFixed(2) ?? "—";
  return <div className={styles.landing} ref={root}>
    <header className={styles.navigation}>
      <Link href="/" className={styles.wordmark} aria-label="QuantSignal home">QuantSignal<span aria-hidden="true">✳</span></Link>
      <nav className={styles.desktopNav} aria-label="Main navigation"><Link href="/market">Market</Link><Link href="/screener">Screener</Link><Link href="/watchlist">Watchlists</Link><Link href="/learn">Learn</Link></nav>
      <div className={styles.account}><AccountNav/></div><Link href="/market" className={styles.mobileMarket}>Market <span aria-hidden="true">+</span></Link>
    </header>
    <button className={styles.motionControl} onClick={toggle} aria-pressed={paused || reduced} disabled={reduced}><span className={styles.motionLabel}>{reduced ? "Reduced motion" : paused ? "Resume motion" : "Pause motion"}</span><span aria-hidden="true">{paused || reduced ? "▷" : "Ⅱ"}</span></button>
    <section className={styles.hero} data-hero aria-labelledby="archive-title">
      <div className={styles.archiveField}><ArchiveField/><div className={styles.fieldLabel}><span>Session archive</span><span>Volume / successive observations</span></div><a className={styles.observation} href="#observation" aria-label="Explore the synthetic 2.40 times relative-volume observation"><span>One observation,<br/>read against its history.</span><strong>2.40×</strong><span className={styles.observationCue} aria-hidden="true">+</span></a></div>
      <h1 id="archive-title" className={styles.heroTitle}><span>Market activity.</span><span>In perspective.</span></h1>
      <div className={styles.heroFooter}><p>Quantitative market activity monitor.<br/>Discover unusual activity. Explore the evidence.</p><span>Synthetic visual study<br/>Not live market data</span><a href="#observation">Explore the observation<span aria-hidden="true">↓</span></a></div>
    </section>
    <section className={styles.documentStage} id="observation" aria-labelledby="document-heading">
      <div className={styles.bridge}><span>Look beyond the move.</span><p data-reveal="lines"><Lines lines={["A session is a fact.", "Its history gives it context."]}/></p><div><SessionStrip/><span>20 prior sessions. One new observation.</span></div></div>
      <div className={styles.documentArrival} data-document>
        <aside className={styles.marginNote}><span>Observation note</span><span>Volume / baseline / interpretation</span><p>The same observation,<br/>now open to inspection.</p></aside>
        <article className={styles.report}>
          <header><span>QuantSignal / Research notes</span><span>Synthetic teaching example</span></header>
          <h2 id="document-heading">A session,<br/>with context.</h2>
          <div className={styles.reportBody}><div className={styles.reportSummary}><span>Relative volume</span><output aria-live="polite" aria-atomic="true" htmlFor="observed-volume">{ratio}<small>×</small></output><p>The observed volume compared with the average of the previous 20 sessions.</p></div><div className={styles.reportEvidence}><VolumeStudy current={current} reveal/><dl><div><dt>Observed volume</dt><dd>{current}M shares</dd></div><div><dt>Prior 20-session mean</dt><dd>50M shares</dd></div><div><dt>Calculation</dt><dd>{current} ÷ 50 = {ratio}×</dd></div></dl></div></div>
          <div className={styles.experiment}><div><label htmlFor="observed-volume">Change the observation.</label><p>The baseline stays the same.</p></div><div><input id="observed-volume" type="range" min="40" max="120" step="10" value={current} aria-valuetext={`${current} million shares`} onChange={event=>setCurrent(Number(event.target.value))}/><div className={styles.rangeLabels}><span>40M shares</span><span>120M shares</span></div></div></div>
          <footer><p>Volume measures participation. It cannot identify who traded, why they traded, or where price goes next.</p><Link href="/learn/glossary#relativeVolume">Read the methodology</Link></footer>
        </article>
      </div>
    </section>
    <section className={styles.method} aria-labelledby="method-heading">
      <header><span>Keep the distinction.</span><h2 id="method-heading" data-reveal="lines"><Lines lines={["Measure the activity.", "Show the workings."]}/></h2></header>
      <div className={styles.methodComposition}><div className={styles.lookbackSpecimen}><span className={styles.lookbackCount}>20<span>+1</span></span><SessionStrip/><div><span>Prior observations</span><span>Observed session</span></div></div><div className={styles.methodCopy}><p data-reveal="lines"><Lines lines={["The observation never", "defines its own baseline."]}/></p><p>QuantSignal keeps the current session separate from the preceding relative-volume window. A reading means something only when its comparison is clear.</p><Link href="/learn#price-volume">Understand the comparison</Link></div></div>
      <div className={styles.methodFoot}><span>Price. Volume. Volatility. Trend.</span><p>Different measurements, different questions.<br/>Explore their values, assumptions and limits together.</p></div>
    </section>
    <ResearchGallery/>
    <section className={styles.history} data-history aria-labelledby="history-heading" id="historical-context">
      <div className={styles.historySticky}>
        <div className={styles.historyField}><ArchiveField/></div>
        <header><span>Read against the archive.</span><h2 id="history-heading">Before the unusual,<br/>there is the usual.</h2><p>Synthetic volume study<br/>20 prior sessions + one observation</p></header>
        <div className={styles.historyVisual}><span className={styles.historyRatio} aria-hidden="true">{ratio}<small>×</small></span><VolumeStudy current={current} animated/></div>
        <div className={styles.historySteps}>
          <div><span>Baseline</span><h3>Establish the reference.</h3><p>Twenty preceding sessions average 50 million shares. The new session is excluded.</p></div>
          <div><span>Observation</span><h3>Keep the new reading.</h3><p>{current} million shares in the observed session. The prior mean remains 50 million.</p></div>
          <div><span>Interpretation</span><h3>Read the difference.</h3><p>{ratio}× the prior mean describes activity. It does not forecast the next price move.</p></div>
        </div>
      </div>
    </section>
    <section className={styles.closing} aria-labelledby="closing-heading">
      <div className={styles.closingIntro}><span>Discover. Understand. Track. Validate.</span><h2 id="closing-heading" data-reveal="lines"><Lines lines={["Follow", "the evidence."]}/></h2><Link className={styles.enterMarket} href="/market">Enter the Market workspace<span aria-hidden="true">+</span></Link></div>
      <aside><p>Begin with the latest stored session. Find what changed, inspect the historical context, and keep the securities you follow in view.</p><p>Data is delayed or end-of-day. Check source, session date and freshness in the workspace.</p><Link href="/learn#limits">Historical evidence, not predictions</Link></aside>
    </section>
    <footer className={styles.footer}>
      <div><span>Quantitative market activity monitor</span><nav aria-label="Footer navigation"><Link href="/market">Market</Link><Link href="/screener">Screener</Link><Link href="/watchlist">Watchlists</Link><Link href="/learn">Learn</Link></nav><a href="#main-content">Back to top</a></div>
      <Link className={styles.footerWordmark} href="/" aria-label="QuantSignal home" data-reveal="lines"><span className={styles.line}><span>QuantSignal</span></span><span className={styles.footerMark} aria-hidden="true">✳</span></Link>
      <div className={styles.footerBottom}><span>Observe. Compare. Investigate.</span><span>Transparent metrics. Explicit limits.</span></div>
    </footer>
  </div>;
}

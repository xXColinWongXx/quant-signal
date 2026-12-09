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
      <div className={styles.archiveField}><ArchiveField/></div>
      <h1 id="archive-title" className={styles.heroTitle}><span>Market activity.</span><span>In perspective.</span></h1>
      <div className={styles.heroFooter}><p>Quantitative market activity monitor.</p><span>Illustrative data · not live</span><a href="#observation">Explore relative volume<span aria-hidden="true">↓</span></a></div>
    </section>
    <section className={styles.documentStage} id="observation" aria-labelledby="document-heading">
      <div className={styles.bridge}><span aria-hidden="true"/><p data-reveal="lines"><Lines lines={["Current volume ÷", "20-session average."]}/></p><div><SessionStrip/><span>20 prior sessions. One new observation.</span></div></div>
      <div className={styles.documentArrival} data-document>
        <aside className={styles.marginNote} aria-hidden="true"/>
        <article className={styles.report}>
          <header><span>Relative volume</span><span>Synthetic teaching example</span></header>
          <h2 id="document-heading">Relative volume,<br/>calculated.</h2>
          <div className={styles.reportBody}><div className={styles.reportSummary}><span>Relative volume</span><output aria-live="polite" aria-atomic="true" htmlFor="observed-volume">{ratio}<small>×</small></output><p>The observed volume compared with the average of the previous 20 sessions.</p></div><div className={styles.reportEvidence}><VolumeStudy current={current} reveal/><dl><div><dt>Observed volume</dt><dd>{current}M shares</dd></div><div><dt>Prior 20-session mean</dt><dd>50M shares</dd></div><div><dt>Calculation</dt><dd>{current} ÷ 50 = {ratio}×</dd></div></dl></div></div>
          <div className={styles.experiment}><div><label htmlFor="observed-volume">Adjust session volume</label><p>The baseline stays the same.</p></div><div><input id="observed-volume" type="range" min="40" max="120" step="10" value={current} aria-valuetext={`${current} million shares`} onChange={event=>setCurrent(Number(event.target.value))}/><div className={styles.rangeLabels}><span>40M shares</span><span>120M shares</span></div></div></div>
          <footer><p>Volume measures participation. It cannot identify who traded, why they traded, or where price goes next.</p><Link href="/learn/glossary#relativeVolume">Read the methodology</Link></footer>
        </article>
      </div>
    </section>
    <section className={styles.method} aria-labelledby="method-heading">
      <header><h2 id="method-heading" data-reveal="lines"><Lines lines={["How the baseline", "is calculated."]}/></h2></header>
      <div className={styles.methodComposition}><div className={styles.lookbackSpecimen}><span className={styles.lookbackCount}>20<span>+1</span></span><SessionStrip/><div><span>Prior observations</span><span>Observed session</span></div></div><div className={styles.methodCopy}><p data-reveal="lines"><Lines lines={["Use the 20 sessions", "before the observation."]}/></p><p>The observed session is excluded from the relative-volume baseline.</p><Link href="/learn#price-volume">Understand the comparison</Link></div></div>

    </section>
    <ResearchGallery/>
    <section className={styles.history} data-history aria-labelledby="history-heading" id="historical-context">
      <div className={styles.historySticky}>
        <div className={styles.historyField}><ArchiveField/></div>
        <header><h2 id="history-heading">Volume and<br/>its baseline.</h2><p>Synthetic volume study<br/>20 prior sessions + one observation</p></header>
        <div className={styles.historyVisual}><span className={styles.historyRatio} aria-hidden="true">{ratio}<small>×</small></span><VolumeStudy current={current} animated/></div>
        <div className={styles.historySteps}>
          <div><span aria-hidden="true"/><h3>Prior 20-session mean</h3><p>Twenty preceding sessions average 50 million shares. The new session is excluded.</p></div>
          <div><span aria-hidden="true"/><h3>Observed volume</h3><p>{current} million shares in the observed session. The prior mean remains 50 million.</p></div>
          <div><span aria-hidden="true"/><h3>Relative volume</h3><p>{ratio}× the prior mean describes activity. It does not forecast the next price move.</p></div>
        </div>
      </div>
    </section>
    <section className={styles.closing} aria-labelledby="closing-heading">
      <div className={styles.closingIntro}><h2 id="closing-heading" data-reveal="lines"><Lines lines={["Explore", "the market."]}/></h2><Link className={styles.enterMarket} href="/market">Enter the Market workspace<span aria-hidden="true">+</span></Link></div>
      <aside><p>Compare the latest session’s returns, volume and anomaly conditions.</p><p>Data is delayed or end-of-day. Check source, session date and freshness in the workspace.</p><Link href="/learn#limits">Historical evidence, not predictions</Link></aside>
    </section>
    <footer className={styles.footer}>
      <div><span>Quantitative market activity monitor</span><nav aria-label="Footer navigation"><Link href="/market">Market</Link><Link href="/screener">Screener</Link><Link href="/watchlist">Watchlists</Link><Link href="/learn">Learn</Link></nav><a href="#main-content">Back to top</a></div>
      <Link className={styles.footerWordmark} href="/" aria-label="QuantSignal home" data-reveal="lines"><span className={styles.line}><span>QuantSignal</span></span><span className={styles.footerMark} aria-hidden="true">✳</span></Link>

    </footer>
  </div>;
}

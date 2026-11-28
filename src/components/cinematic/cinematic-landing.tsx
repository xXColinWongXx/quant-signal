"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { demoRelativeVolume, priorVolumes } from "@/components/landing/demo-data";
import styles from "./cinematic.module.css";

import { directions } from "./directions";
type Direction = typeof directions[number];
const names = { archive: "Session archive", ratio: "Relative scale", edition: "Research edition" };
const products = [
  { name: "Market", verb: "Find the change.", text: "Start with the latest stored session. Explore unusual activity across the tracked universe, then inspect the evidence behind each flag.", href: "/market", detail: "Session changes / activity reasons / historical baselines" },
  { name: "Screener", verb: "Make the question precise.", text: "Set your own conditions for returns, relative volume, volatility and trend. Explore the same transparent metrics used throughout QuantSignal.", href: "/screener", detail: "Your conditions / shared metrics / reproducible filters" },
  { name: "Watchlists", verb: "Keep the context close.", text: "Bring the securities you follow into one view. Compare their latest activity and return to the underlying analysis. Sign in to save your lists.", href: "/watchlist", detail: "Saved securities / sortable observations / ongoing research" },
  { name: "Learn", verb: "Understand the measurement.", text: "Explore how each metric is calculated, what its baseline means, and where interpretation stops. Follow the calculation, not an unexplained score.", href: "/learn", detail: "Plain-language explanations / formulas / limitations" },
];

/** Original synthetic volume texture, not actual observations or anomaly classifications. */
export function ArchiveArt({ compact = false }: { compact?: boolean }) {
  const rows = compact ? 14 : 30;
  return <svg className={styles.archiveSvg} viewBox="0 0 1400 650" fill="none" aria-hidden="true">
    {Array.from({ length: rows }, (_, row) => <g key={row} opacity={0.22 + (row % 5) * 0.12}>
      {Array.from({ length: 90 }, (_, col) => {
        const value = ((row * 31 + col * 17 + col * row * 3) % 37) / 37;
        const x = col * 17 - row * 3;
        const y = row * (650 / rows) + 8;
        return <path key={col} d={`M${x} ${y}v${3 + value * 15}`} stroke="currentColor" strokeWidth={col > 64 && col < 68 ? 2.5 : 1} />;
      })}
    </g>)}
    <path d="M1092 0V650" stroke="currentColor" opacity=".7"/>
    <path d="M1080 12h24M1080 638h24" stroke="currentColor"/>
  </svg>;
}

function VolumeBars({ current = 120, reveal = false }: { current?: number; reveal?: boolean }) {
  return <svg className={`${styles.volumeSvg} ${reveal ? styles.historyBars : ""}`} viewBox="0 0 900 300" role="img" aria-label={`Synthetic volume: twenty prior sessions averaging 50 million shares, followed by ${current} million shares.`}>
    {[...priorVolumes, current].map((value, i) => <rect key={i} className={i === 20 ? styles.currentBar : styles.priorBar} x={i * 41 + 7} y={260 - value * 1.7} width={i === 20 ? 30 : 22} height={value * 1.7} fill="currentColor" opacity={i === 20 ? 1 : .35 + (i % 3) * .12} />)}
    <path d="M0 175H890" stroke="currentColor" strokeDasharray="3 5" opacity=".7"/>
    <text x="5" y="292" fill="currentColor" fontSize="14">20 prior sessions</text><text x="804" y="292" fill="currentColor" fontSize="14">Observed</text>
    <text x="5" y="160" fill="currentColor" fontSize="14">50M baseline</text>
  </svg>;
}

function Report({ current }: { current: number }) {
  const ratio = demoRelativeVolume(current)?.toFixed(2) ?? "—";
  return <article className={styles.report} data-reveal="paper">
    <header><span>QuantSignal / Observation note</span><span>Synthetic specimen</span></header>
    <h2>A session,<br/>with context.</h2>
    <div className={styles.reportBody}>
      <div className={styles.reportReading}><span>Relative volume</span><strong>{ratio}<small>×</small></strong><p>Observed volume divided by the mean of the previous 20 sessions. The observed session is excluded from its own baseline.</p></div>
      <div className={styles.reportEvidence}><VolumeBars current={current}/><dl><div><dt>Observed volume</dt><dd>{current}M shares</dd></div><div><dt>Prior 20-session mean</dt><dd>50M shares</dd></div><div><dt>Calculation</dt><dd>{current} ÷ 50 = {ratio}×</dd></div></dl></div>
    </div>
    <footer><p>Volume measures participation. It does not identify who traded, why they traded, or where price goes next.</p><Link href="/learn/glossary#relativeVolume">Read the methodology</Link></footer>
  </article>;
}

function ProductGraphic({ selected }: { selected: number }) {
  if (selected === 0) return <div className={styles.productSpecimen}><span>Synthetic observation / relative volume</span><div className={styles.specimenRows}>{[["ALPHA", "2.40×", 96], ["BETA", "1.60×", 64], ["GAMMA", "1.20×", 48], ["DELTA", "0.80×", 32]].map(([name, value, width]) => <div key={name}><span>{name}</span><i style={{ width: `${width}%` }}/><b>{value}</b></div>)}</div><small>Illustrative names. Ranking alone is not an anomaly flag.</small></div>;
  if (selected === 1) return <div className={styles.productSpecimen}><span>An explicit research question</span><div className={styles.filterEquation}><span>Relative volume</span><strong>≥ 2.00×</strong><span>Price vs. 20-session average</span><strong>Above</strong></div><small>Illustrative conditions, not an investment recommendation.</small></div>;
  if (selected === 2) return <div className={styles.productSpecimen}><span>Your research, kept in view</span><div className={styles.watchGraphic}>{["ALPHA", "BETA", "GAMMA"].map((name, i) => <div key={name}><span>{name}</span><svg viewBox="0 0 220 55" aria-hidden="true"><path d={Array.from({length:24},(_,n)=>`${n?'L':'M'}${n*9} ${38-((n*13+i*9)%25)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5"/></svg><b>{["2.40×","1.60×","1.20×"][i]}</b></div>)}</div><small>Synthetic names and independent-scale illustrative traces.</small></div>;
  return <div className={styles.productSpecimen}><span>Every number has a method</span><div className={styles.learnGraphic}><strong>120M</strong><span>50M</span><b>= 2.40×</b></div><p>One observed session.<br/>Twenty prior sessions.<br/>A transparent comparison.</p></div>;
}

export function CinematicLanding({ direction }: { direction: Direction }) {
  const root = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const history = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);
  const [current, setCurrent] = useState(120);
  const [selected, setSelected] = useState(0);
  const [historyStep, setHistoryStep] = useState(0);
  const ratio = demoRelativeVolume(current)?.toFixed(2) ?? "—";

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const enabled = !motion.matches && !paused;
      element.dataset.motion = enabled ? "on" : "off";
      const top = hero.current?.getBoundingClientRect().top ?? 0;
      element.style.setProperty("--hero-shift", `${enabled ? Math.min(180, Math.max(0, -top * .22)) : 0}px`);
      const rect = history.current?.getBoundingClientRect();
      const progress = rect ? Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight))) : 0;
      element.style.setProperty("--history-progress", String(enabled ? progress : 1));
      element.querySelectorAll<HTMLElement>("[data-reveal]:not([data-visible])").forEach(node => {
        const bounds = node.getBoundingClientRect();
        if (bounds.top < innerHeight * .94 && bounds.bottom > 0) node.dataset.visible = "true";
      });
      setHistoryStep(enabled ? Math.min(2, Math.floor(progress * 3)) : 2);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", schedule); removeEventListener("resize", schedule); motion.removeEventListener("change", schedule); };
  }, [paused]);

  return <div ref={root} className={`${styles.landing} ${styles[direction]}`} data-paused={paused}>
    <nav className={styles.reviewBar} aria-label="Prototype directions"><Link href="/design/cinematic">All studies</Link><div>{directions.map(d=><Link key={d} href={`/design/cinematic/${d}`} aria-current={d === direction ? "page" : undefined}>{names[d]}</Link>)}</div><button onClick={()=>setPaused(!paused)} aria-pressed={paused}>{paused ? "Enable motion" : "Pause motion"}</button></nav>
    <header className={styles.navigation}><Link href="/" aria-label="QuantSignal home" className={styles.wordmark}>QuantSignal<span aria-hidden="true">✳</span></Link><Link href="/market">Open Market <span aria-hidden="true">+</span></Link></header>
    <section className={styles.hero} ref={hero} aria-labelledby="hero-title">
      {direction === "archive" && <>
        <div className={styles.archiveField}><ArchiveArt/><div className={styles.fieldAnnotation}><span>Session archive</span><span>Volume / successive observations</span></div><div className={styles.archiveCut}><span>One observation,<br/>read against its history.</span><b>2.40×</b></div></div>
        <div className={styles.archiveTitle}><h1 id="hero-title"><span>Market activity.</span><span>In perspective.</span></h1></div>
      </>}
      {direction === "ratio" && <>
        <div className={styles.ratioHeading}><h1 id="hero-title">Unusual is<br/>a comparison.</h1><p>One session.<br/>Twenty sessions of context.</p></div>
        <div className={styles.ratioInstrument}><div className={styles.giantRatio} key={ratio} aria-live="polite" aria-atomic="true">{ratio}<span>×</span></div><div className={styles.ratioScale}><div><span>Baseline</span><i style={{width:'41.666%'}}/><b>50M</b></div><div><span>Observed</span><i style={{width:`${current/120*100}%`}}/><b>{current}M</b></div></div></div>
        <div className={styles.measureControls} aria-label="Synthetic observed volume">{[40,80,120].map(value=><button key={value} aria-pressed={current===value} onClick={()=>setCurrent(value)}>{value}M shares</button>)}<span>Change the observation</span></div>
      </>}
      {direction === "edition" && <>
        <div className={styles.editionDateline}><span>Research edition</span><span>Completed sessions. Measured context.</span></div>
        <h1 id="hero-title" className={styles.editionTitle}><span>The daily</span><span>deviation.</span></h1>
        <div className={styles.editionPlate}><div><span>Volume study</span><strong>{ratio}<small>×</small></strong><p>Participation, in context.</p></div><VolumeBars current={current}/></div>
        <div className={styles.editionMargin}><span>Observed<br/><b>{current}M shares</b></span><span>Prior-session mean<br/><b>50M shares</b></span><span>Lookback<br/><b>20 sessions</b></span></div>
      </>}
      <div className={styles.heroFooter}><p>Quantitative market activity monitor.<br/>Discover unusual activity. Explore the evidence.</p><span>Synthetic visual study<br/>Not live market data</span><a href="#observation">Explore the observation <span aria-hidden="true">↓</span></a></div>
    </section>
    <section className={styles.reportStage} id="observation" aria-label="A complete observation note">
      <div className={styles.reportIntro} data-reveal="type"><p>A move is the beginning.<br/>The evidence is the story.</p><span>Price, volume, volatility and trend.<br/>Measured against a security’s own history.</span></div>
      <Report current={current}/>
    </section>
    <section className={styles.method} aria-labelledby="method-title">
      <h2 id="method-title" data-reveal="type">Look closer.</h2>
      <div className={styles.methodOne} data-reveal="type"><p>A large move means more<br/>when you know what<br/>came before it.</p><span>Discover / Understand</span></div>
      <div className={styles.methodTwo} data-reveal="type"><span className={styles.methodMark} aria-hidden="true">20<span>+1</span></span><div><p>Keep the observation.<br/>Keep its baseline.<br/>Keep the distinction.</p><span>The observed session never enters its own relative-volume baseline.</span></div></div>
    </section>
    <section className={styles.capabilities} aria-labelledby="capabilities-title">
      <div className={styles.capabilityHeading}><h2 id="capabilities-title" data-reveal="type">Ways to investigate.</h2><p>One analytical foundation.<br/>Four ways into the evidence.</p></div>
      <div className={styles.productGallery}>
        <div className={styles.productList} aria-label="Explore product areas">{products.map((product,index)=><button key={product.name} aria-pressed={selected===index} aria-controls="product-preview" onClick={()=>setSelected(index)} onPointerEnter={event=>{if(event.pointerType==='mouse')setSelected(index);}} onFocus={()=>setSelected(index)}><span>{product.name}</span><span aria-hidden="true">{selected===index ? "−" : "+"}</span></button>)}</div>
        <div className={styles.productPreview} id="product-preview" key={selected}><ProductGraphic selected={selected}/><div className={styles.productDescription}><h3>{products[selected].verb}</h3><p>{products[selected].text}</p><Link href={products[selected].href}>Explore {products[selected].name}</Link></div><span className={styles.productDetail}>{products[selected].detail}</span></div>
      </div>
    </section>
    <section className={styles.history} ref={history} aria-labelledby="history-title">
      <div className={styles.historySticky}>
        <div className={styles.historyTop}><h2 id="history-title">Before the unusual,<br/>there is the usual.</h2><p>Synthetic volume study<br/>20 prior sessions + one observation</p></div>
        <div className={styles.historyVisual}><div className={styles.historyNumber} aria-hidden="true">{ratio}<span>×</span></div><VolumeBars current={current} reveal/></div>
        <div className={styles.historySteps}>{[
          ["Build the baseline.","Twenty prior completed sessions define the reference: 50 million shares on average."],
          ["Add the observation.",`${current} million shares in the observed session. Keep it separate from the historical baseline.`],
          ["Read the difference.",`${ratio}× the prior-session mean. A description of activity, not a forecast of price.`],
        ].map(([title,text],i)=><div key={title} data-active={historyStep===i}><h3>{title}</h3><p>{text}</p></div>)}</div>
      </div>
    </section>
    <section className={styles.closing}><div><p>Observe. Compare. Investigate.</p><h2 data-reveal="type">Follow<br/>the evidence.</h2><Link href="/market">Enter the Market workspace <span aria-hidden="true">+</span></Link></div><aside><p>QuantSignal uses stored, completed daily sessions. Data is delayed or end-of-day; source and freshness appear in the analytical workspace.</p><p>Historical patterns describe what happened. They do not guarantee what happens next.</p><Link href="/learn#limits">Understand the limits</Link></aside></section>
    <footer className={styles.footer}><Link href="/">QuantSignal</Link><span>{names[direction]} · Design prototype</span><Link href="/design/cinematic">Compare the three directions</Link></footer>
  </div>;
}

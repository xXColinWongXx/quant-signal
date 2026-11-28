"use client";
import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { Lines } from "./lines";
import styles from "./session-archive.module.css";

const areas = [
  { name: "Market", title: "Start with what changed.", text: "Read the latest stored session across the tracked universe. Separate descriptive rankings from unusual-activity flags, then inspect the reasons behind each flag.", href: "/market", caption: "Discovery / session changes / explicit rule evidence" },
  { name: "Screener", title: "Ask a more precise question.", text: "Set conditions for returns, volume, volatility and trend. Every filter uses the same quantitative foundation as the rest of the workspace.", href: "/screener", caption: "Conditions / shared calculations / reproducible filters" },
  { name: "Watchlists", title: "Return to the names you follow.", text: "Save securities, compare their latest readings and open the underlying analysis. Sign in to keep your research together between sessions.", href: "/watchlist", caption: "Saved securities / sortable metrics / ongoing observation" },
  { name: "Learn", title: "Know what the number means.", text: "Follow the formula, its lookback and its limits. Plain-language explanations connect the measurement to the market activity it describes.", href: "/learn", caption: "Concepts / calculation methods / interpretation limits" },
];

function Specimen({ selected }: { selected: number }) {
  if (selected === 0) return <div className={styles.marketSpecimen}>
    <div className={styles.specimenLabel}><span>Activity extract</span><span>Synthetic names & values</span></div>
    <div className={styles.observationHeadline}><strong>2.40<small>×</small></strong><span>ALPHA<br/>Relative volume</span></div>
    <div className={styles.specimenTable}><div><span>Observation</span><span>Relative volume</span></div>{[["ALPHA", "2.40×"], ["BETA", "1.60×"], ["GAMMA", "0.80×"]].map(([name, value], index) => <div key={name}><span>{name}</span><i style={{width:`${[80,53,27][index]}%`}}/><b>{value}</b></div>)}</div>
    <p>A ranking compares securities. A flag checks a security against its own historical rules.</p>
  </div>;
  if (selected === 1) return <div className={styles.screenSpecimen}>
    <div className={styles.specimenLabel}><span>A research question</span><span>Illustrative conditions</span></div>
    <div><span>Relative volume</span><strong>≥ 2.00×</strong></div><div><span>Price / SMA20</span><strong>Above</strong></div>
    <p>Both conditions must match.<br/>A match is not a recommendation.</p>
  </div>;
  if (selected === 2) return <div className={styles.watchSpecimen}>
    <div className={styles.specimenLabel}><span>Research list</span><span>Synthetic example</span></div>
    <h3>Keep in view.</h3>
    {[["ALPHA", "2.40×"], ["BETA", "1.60×"], ["GAMMA", "0.80×"]].map(([name, value], index) => <div className={styles.watchRow} key={name}><span>{name}</span><svg viewBox="0 0 210 50" aria-hidden="true"><path d={Array.from({length:22},(_,i)=>`${i?'L':'M'}${i*10} ${35-((i*13+index*7)%27)}`).join(' ')} stroke="currentColor" fill="none"/></svg><span>{value}</span></div>)}
    <p>Relative volume beside illustrative price traces.<br/>Traces use independent scales.</p>
  </div>;
  return <div className={styles.learnSpecimen}>
    <div className={styles.specimenLabel}><span>Relative volume</span><span>Method note</span></div>
    <div className={styles.fraction}><div><strong>120M</strong><span>50M</span></div><b>= 2.40×</b></div>
    <p>Observed volume ÷ prior 20-session mean.<br/>The observation is excluded from its own baseline.</p>
    <span className={styles.specimenFoot}>Missing history remains unknown. Never zero.</span>
  </div>;
}

export function ResearchGallery() {
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const selectWithKeyboard = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number;
    if (["ArrowDown", "ArrowRight"].includes(event.key)) next = (index + 1) % areas.length;
    else if (["ArrowUp", "ArrowLeft"].includes(event.key)) next = (index + areas.length - 1) % areas.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = areas.length - 1;
    else return;
    event.preventDefault();
    setSelected(next);
    buttons.current[next]?.focus();
  };
  return <section className={styles.gallery} aria-labelledby="research-heading" id="research">
    <header><span>From observation to investigation</span><h2 id="research-heading" data-reveal="lines"><Lines lines={["Choose your", "next question."]}/></h2><p>One analytical foundation.<br/>Four ways into the evidence.</p></header>
    <div className={styles.galleryBody}>
      <div className={styles.tabs} role="tablist" aria-label="Research tools" aria-orientation="vertical">
        {areas.map((area, index) => <button key={area.name} ref={element=>{buttons.current[index]=element;}} role="tab" id={`research-tab-${index}`} aria-selected={selected === index} aria-controls={`research-panel-${index}`} tabIndex={selected === index ? 0 : -1} onClick={()=>setSelected(index)} onKeyDown={event=>selectWithKeyboard(event,index)}><span>{area.name}</span><span aria-hidden="true">{selected === index ? "−" : "+"}</span></button>)}
      </div>
      {areas.map((area,index)=><div key={area.name} id={`research-panel-${index}`} role="tabpanel" aria-labelledby={`research-tab-${index}`} hidden={selected !== index} className={styles.galleryPanel}>
        {selected === index && <><div className={styles.specimen}><Specimen selected={index}/></div><div className={styles.areaCopy}><h3>{area.title}</h3><p>{area.text}</p><Link href={area.href}>Explore {area.name}<span aria-hidden="true">+</span></Link></div><p className={styles.areaCaption}>{area.caption}</p></>}
      </div>)}
    </div>
  </section>;
}

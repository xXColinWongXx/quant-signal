"use client";

import { interpretValue } from "@/lib/education/interpretation";
import { concepts } from "@/lib/education/concepts";

import Link from "next/link";
import { useState } from "react";
import { Arrow } from "./landing-icons";
import { sampleStocks, signedReturn } from "./demo-data";

export function ActivityStudy() {
  const [symbol, setSymbol] = useState("NVDA");
  const [explanation, setExplanation] = useState<"meaning" | "calculation">("meaning");
  const [view, setView] = useState<"map" | "list">("map");
  const selected = sampleStocks.find(stock => stock.symbol === symbol)!;
  return <section className="qs-activity qs-section" id="discover" aria-labelledby="activity-heading">
    <div className="qs-section-line"><span className="qs-overline"><i>02</i> Explore the wider picture</span><span className="qs-example"><span /> Six synthetic examples · not live market data</span></div>
    <div className="qs-section-intro"><h2 id="activity-heading">Find the move.<br /><em>Understand the context.</em></h2><p>Price and volume tell different parts of the story. Select a security to see how the two fit together.</p></div>
    <div className="qs-research-canvas">
      <div className="qs-map-panel">
        <div className="qs-map-toolbar"><div><span className="qs-small-label">Explore the examples</span><p>Daily return & relative volume</p></div><div className="qs-segmented" aria-label="Example display"><button type="button" onClick={() => setView("map")} aria-pressed={view === "map"}>Map</button><button type="button" onClick={() => setView("list")} aria-pressed={view === "list"}>List</button></div></div>
        {view === "map" ? <div className="qs-scatter"><span className="qs-axis-title">Relative volume</span><div className="qs-y-ticks">{[4, 3, 2, 1, 0].map(value => <span key={value}>{value}×</span>)}</div><div className="qs-plot"><div className="qs-map-reference"><span>1× · usual volume</span></div><div className="qs-zero-line" />{sampleStocks.map(stock => <button key={stock.symbol} type="button" className="qs-point" aria-pressed={symbol === stock.symbol} aria-controls="selected-evidence" aria-label={`${stock.symbol}, ${signedReturn(stock.dailyReturn)} daily return, ${stock.volume.toFixed(1)} times relative volume`} style={{ left: `${(stock.dailyReturn + 6) / 12 * 100}%`, bottom: `${stock.volume / 4 * 100}%` }} onClick={() => setSymbol(stock.symbol)}><span>{stock.symbol}</span><i /></button>)}</div><div className="qs-x-ticks">{["−6%", "−3%", "0%", "+3%", "+6%"].map(value => <span key={value}>{value}</span>)}</div><span className="qs-x-title">Daily price change</span></div> : <div className="qs-example-table"><table><caption className="sr-only">Synthetic security examples. Select a symbol to inspect its context.</caption><thead><tr><th>Security</th><th>Daily return</th><th>Relative volume</th></tr></thead><tbody>{sampleStocks.map(stock => <tr key={stock.symbol} data-selected={symbol === stock.symbol}><th><button type="button" aria-pressed={symbol === stock.symbol} onClick={() => setSymbol(stock.symbol)}>{stock.symbol}<Arrow /></button></th><td>{signedReturn(stock.dailyReturn)}</td><td>{stock.volume.toFixed(1)}×</td></tr>)}</tbody></table></div>}
        <div className="qs-map-bottom"><span className="qs-map-legend"><i /> Selected security</span><span>Position shows values. Marker size is constant.</span></div>
      </div>
      <aside className="qs-evidence" id="selected-evidence">
        <div className="qs-evidence-identity" aria-live="polite"><span className="qs-small-label">Your selected example</span><div><h3>{selected.symbol}</h3></div><p>{selected.name}</p></div>
        <div className="qs-evidence-values" aria-live="polite"><div><span>Daily return</span><strong>{signedReturn(selected.dailyReturn)}</strong></div><div><span>Relative volume</span><strong>{selected.volume.toFixed(1)}<small>×</small></strong></div></div>
        <div className="qs-evidence-tabs" aria-label="Explanation detail"><button type="button" aria-pressed={explanation === "meaning"} onClick={() => setExplanation("meaning")}>What it means</button><button type="button" aria-pressed={explanation === "calculation"} onClick={() => setExplanation("calculation")}>Show the calculation</button></div>
        <div className="qs-evidence-explanation" aria-live="polite"><div key={`${symbol}-${explanation}`} className="qs-detail-enter">{explanation === "meaning" ? <><p className="qs-evidence-headline">Price {selected.dailyReturn >= 0 ? "rose" : "fell"}.<br /><em>Volume was {selected.volume > 1 ? "above" : "below"} usual.</em></p><p>{interpretValue("relativeVolume", selected.volume)} It adds context to the {Math.abs(selected.dailyReturn).toFixed(1)}% price {selected.dailyReturn >= 0 ? "rise" : "fall"}.</p><span className="qs-small-print">{concepts.relativeVolume.caveat}</span></> : <><div className="qs-mini-equation"><span>{selected.current}M<small>Current shares</small></span><b>÷</b><span>{selected.baseline}M<small>Prior average</small></span></div><div className="qs-ratio-comparison" aria-hidden="true"><div style={{ width: `${100 / 3.5}%` }} /><div style={{ width: `${selected.volume / 3.5 * 100}%` }} /></div><p>Current volume ÷ mean volume of the 20 prior sessions = <strong>{selected.volume.toFixed(1)}×</strong>.</p><span className="qs-small-print">The current session is excluded from its own baseline.</span></>}</div></div>
        <Link href={`/stocks/${selected.symbol}`} className="qs-evidence-link">Analyze {selected.symbol} in the workspace <Arrow /></Link><span className="qs-small-print">Opens actual stored data, separate from these examples.</span>
      </aside>
    </div>
    <div className="qs-section-end"><span>A teaching map. Your research starts with the data.</span><Link className="qs-text-link" href="/market">Explore market activity <Arrow /></Link></div>
  </section>;
}

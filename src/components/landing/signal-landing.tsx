"use client";

import Link from "next/link";
import { useState } from "react";
import { SignalField } from "./signal-field";
import { Arrow, Brand, MotionIcon } from "./landing-icons";
import { VolumeStudy } from "./volume-study";
import { ActivityStudy } from "./activity-study";

export function SignalLanding() {
  const [paused, setPaused] = useState(false);
  return <div className={`signal-landing${paused ? " motion-paused" : ""}`}>
    <div className="qs-opening">
      <header className="qs-nav"><Link href="/" aria-label="QuantSignal home"><Brand /></Link><nav aria-label="Landing navigation"><a href="#understand">How it works</a><a href="#discover">Explore an example</a><Link href="/sign-in">Sign in</Link></nav><Link href="/market" className="qs-button qs-button-outline">Open workspace <Arrow /></Link></header>
      <section className="qs-hero" aria-labelledby="hero-heading">
        <SignalField paused={paused} />
        <div className="qs-hero-content"><p className="qs-overline"><span className="qs-status-dot" /> Quantitative market activity monitor</p><h1 id="hero-heading">Question<br />the <em>ordinary.</em></h1><p className="qs-hero-description">Discover stocks showing unusual activity. Understand the price moves, volume, and historical context behind them—all in one research workspace.</p><div className="qs-hero-actions"><Link className="qs-button" href="/market">Explore market activity <Arrow /></Link><a className="qs-text-link" href="#understand">See how it works <Arrow down /></a></div><p className="qs-hero-scope">50 curated US stocks <span /> Daily / end-of-day data</p></div>
        <a href="#understand" className="qs-terrain-note"><span className="qs-note-line" /><span className="qs-small-label">A question worth exploring</span><em>What makes a move<br />unusual?</em><span className="qs-note-action">Start with its history <Arrow /></span></a>
        <div className="qs-hero-bottom"><a href="#understand"><span className="qs-scroll-icon"><Arrow down /></span>From a market move to an explanation</a><button type="button" onClick={() => setPaused(!paused)} aria-pressed={paused}><MotionIcon paused={paused} />{paused ? "Resume artwork" : "Pause artwork"}</button><span className="qs-art-caption">Generative landscape · not market data</span></div>
      </section>
    </div>
    <div className="qs-bridge"><div><span className="qs-overline">The idea behind QuantSignal</span><p>A move becomes meaningful<br />when you know <em>what’s usual.</em></p></div><svg viewBox="0 0 460 130" fill="none" role="img" aria-label="A schematic curve rising above a historical baseline"><path className="qs-bridge-baseline" d="M10 94H450"/><path className="qs-bridge-curve" d="M10 94H128C164 94 170 27 205 27S239 94 278 94H450"/><circle cx="205" cy="27" r="4"/><text x="322" y="115">Historical baseline</text></svg></div>
    <VolumeStudy />
    <div className="qs-connection"><span className="qs-connection-line" /><p>Now put that understanding<br /><em>into the wider picture.</em></p><a href="#discover" aria-label="Continue to the activity map"><Arrow down /></a></div>
    <ActivityStudy />
    <footer className="qs-footer"><Link href="/" aria-label="QuantSignal home"><Brand /></Link><nav aria-label="Research tools"><Link href="/market">Market</Link><Link href="/screener">Screener</Link><Link href="/watchlist">Watchlists</Link></nav><a href="#hero-heading" className="qs-back-top">Back to top <span><Arrow down /></span></a><div className="qs-footer-note"><span>Daily / end-of-day observations. Session dates and data coverage are shown in the workspace.</span><span>Research tools, not price predictions or investment advice.</span></div></footer>
  </div>;
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { horizons } from "@/lib/historical-context";
import { eventHref, outcomeDistribution, researchOrigin, researchSelection, selectionParams, sortEvents, type ResearchData, type ResearchOrder, type ResearchSelection } from "@/lib/historical-context/presentation";
import { directionClass } from "@/lib/semantic-colors";
import { formatActivityValue as format } from "@/lib/unusual-activity/formatting";
import { sessionLabel } from "@/lib/session-label";

const direction=(sign:number)=>sign>0?"positive":sign<0?"negative":"zero";
const outcome=(value:number|null)=><span className={`numeric ${directionClass(value)} ${value===null?"research-unavailable":""}`}>{format(value,"return")}</span>;

export function HistoricalExplorer({data,pointInTime=false,symbol,initial,market,marketDate,screen,watch}:{data:ResearchData;pointInTime?:boolean;symbol?:string;initial?:ResearchSelection;market?:string;marketDate?:string|null;screen?:string;watch?:string}) {
  const [selection,setSelection]=useState<ResearchSelection>(initial??{condition:"",horizon:5,order:"newest"});
  const [selectedDate,setSelectedDate]=useState<string|null>(null);
  const [page,setPage]=useState(0);
  const [expanded,setExpanded]=useState(false);
  const eventDetail=useRef<HTMLElement>(null);
  const comparison=data.comparisons.find(item=>item.criteria.reason===selection.condition)??data.comparisons[0];
  const criteria=comparison?.criteria;
  const horizon=selection.horizon;
  const events=useMemo(()=>{const dates=new Set(comparison?.dates);return data.events.filter(event=>dates.has(event.date));},[comparison,data.events]);
  const sorted=useMemo(()=>sortEvents(events,horizon,selection.order),[events,horizon,selection.order]);
  const distribution=useMemo(()=>outcomeDistribution(events,horizon),[events,horizon]);
  const selected=events.find(event=>event.date===selectedDate)??sorted[0];
  const summary=comparison?.summaries[horizon];
  // Native history keeps local exploration shareable without route requests or new analytics work.
  const update=(patch:Partial<ResearchSelection>)=>{
    const next={...selection,condition:criteria?.reason??"",...patch};setSelection(next);setPage(0);setSelectedDate(null);
    const url=new URL(window.location.href);for(const [key,value]of selectionParams(next))url.searchParams.set(key,value);
    url.hash="historical-context";window.history.replaceState(null,"",url);
  };
  useEffect(()=>{
    const restore=()=>{setSelection(researchSelection(new URLSearchParams(window.location.search)));setPage(0);setSelectedDate(null);};
    window.addEventListener("popstate",restore);return()=>window.removeEventListener("popstate",restore);
  },[]);
  const origin=data.asOf?researchOrigin(data.asOf,{...selection,condition:criteria?.reason??""}):null;
  const x=(value:number)=>48+(value-distribution.low)/(distribution.high-distribution.low)*604;
  const y=(index:number)=>32+(distribution.values.length<2?70:index/(distribution.values.length-1)*140);
  const available=summary?.count??0;
  return <section id="historical-context" aria-labelledby="historical-context-heading" className="historical-research">
    <header><h2 id="historical-context-heading">Historical context · Similar past events</h2><span>{pointInTime?"Condition on":"Current condition"} · {sessionLabel(data.asOf)}</span></header>
    <p>Historical outcomes describe this stock’s past, not a forecast of its next move.</p>
    <p className="research-cutoff">Analysis cutoff · <strong>{sessionLabel(data.asOf)}</strong>. {pointInTime?"As known on this date: ":""}Matches and outcomes use only sessions stored through this date. What followed this session is not included.</p>
    {data.message ? <p role="status">{data.message}</p> : criteria && comparison && <>
      {selection.condition && selection.condition!==criteria.reason && <p role="status">The requested condition did not trigger on this analysis session. Showing the default comparison: {criteria.label}.</p>}
      {data.comparisons.length>1 && <label className="research-condition">Compare a triggered condition <select aria-label="Historical matching condition" value={criteria.reason} onChange={event=>update({condition:event.target.value})}>{data.comparisons.map((item,i)=><option key={item.criteria.reason} value={item.criteria.reason}>{item.criteria.label}{i===0?" · default":""}</option>)}</select></label>}
      <div className="research-criteria"><p>Match: <strong>{criteria.label}</strong> triggered, {direction(criteria.momentumSign)} 20-session return{criteria.returnZSign!==null?`, and ${direction(criteria.returnZSign)} return z-score`:""}.</p><p>Search period · {sessionLabel(data.first)} to before {sessionLabel(data.asOf)} · {data.observations} stored observations through cutoff.</p></div>
      <p className="research-count"><strong>{events.length} matching {events.length===1?"session":"sessions"}</strong> among {comparison.eligible} evaluable prior sessions. {comparison.excluded} lack required history or values. {comparison.eligible-events.length} evaluated sessions did not match.</p>
      <details className="research-method"><summary>How matches and outcomes work</summary><div>
        <p>The first triggered engine rule defines the default comparison: Large Price Move, Elevated Volume, High Relative Volume, then Elevated Volatility. You may choose another condition that triggered on the analysis date. Other current reasons need not match. Criteria never widen to produce more results; this is shared-condition matching, not a similarity score.</p>
        <p>Each event uses only information through that session. Matching requires the same positive, zero or negative 20-session return; Large Price Move also requires the same return-z-score sign, which is not necessarily price direction. Outcomes never determine qualification.</p>
        <p>Outcomes measure closing-price change after 1, 5 or 20 subsequent stored sessions. Incomplete or invalid windows are unavailable, never zero. Counts can differ by horizon. The current session is not a historical match. Returns use split-adjusted prices and exclude dividend reinvestment.</p>
        <p>Median is the middle outcome; average includes every outcome and can be pulled by outliers. Best and worst show observed spread, not limits on future outcomes. Positive counts exclude zero returns and are not probabilities.</p>
        <p>Adjacent events and their outcomes can overlap; observations are not independent. Small samples provide limited context, and large samples do not guarantee reliability. Retrospectively choosing a condition or inspecting the most extreme outcomes introduces selection bias. Similar conditions do not establish causation.</p>
        <p>Current rule configuration and provider-adjusted history are used for past sessions. Later provider corrections cannot be undone; missing exchange sessions cannot be inferred from stored observations. This is not a vintage data archive or a backtest.</p>
        <Link href="/learn/glossary#historicalOutcomes">Historical outcomes explained</Link>
      </div></details>
      {events.length===0 ? <p role="status">No sufficiently similar historical events were found using the current criteria.</p> : <>
        {events.length<5 && <p className="research-caution">Only {events.length} comparable historical {events.length===1?"event was":"events were"} found. Treat these outcomes as limited historical context.</p>}
        <div className="research-outcome-grid"><div className="research-summary-scroll" role="region" aria-label="Historical outcome summaries" tabIndex={0}><table className="data-table research-summary"><caption>Forward price returns · each horizon has its own available sample</caption><thead><tr><th scope="col">Among {events.length} {events.length===1?"match":"matches"}</th>{horizons.map(n=><th key={n} scope="col" data-selected={n===horizon}><button aria-pressed={n===horizon} onClick={()=>update({horizon:n})}>{n}D forward</button></th>)}</tr></thead><tbody>
          <tr><th scope="row">Available outcomes</th>{horizons.map(n=><td key={n} className="numeric">{comparison.summaries[n].count} / {events.length}</td>)}</tr>
          <tr><th scope="row">Unavailable</th>{horizons.map(n=><td key={n} className="numeric">{events.length-comparison.summaries[n].count}</td>)}</tr>
          {([['Median','median'],['Average','average'],['Worst','worst'],['Best','best']] as const).map(([label,key])=><tr key={key}><th scope="row">{label}</th>{horizons.map(n=><td key={n}>{outcome(comparison.summaries[n][key])}</td>)}</tr>)}
          <tr><th scope="row">Positive / available</th>{horizons.map(n=><td key={n} className="numeric">{comparison.summaries[n].positive} / {comparison.summaries[n].count}</td>)}</tr>
        </tbody></table></div>
        <div className="research-outcomes" aria-live="polite">
          <div><h3>{horizon}-session outcome distribution</h3><p>{available} available · {events.length-available} unavailable out of {events.length} matched {events.length===1?"event":"events"}.</p></div>
          {available>0 && available<5 && <p className="research-caution">Only {available} available {available===1?"outcome":"outcomes"} for this horizon; limited historical context.</p>}
          {available ? <figure className="outcome-distribution"><svg viewBox="0 0 700 225" role="img" aria-label={`${horizon}-session observed return distribution, ${available} outcomes. Worst ${format(summary!.worst,"return")}, median ${format(summary!.median,"return")}, best ${format(summary!.best,"return")}. Exact observations are available in Inspect matched sessions.`}>
            <line x1={x(0)} x2={x(0)} y1="22" y2="185" className="outcome-zero"/><text x={x(0)} y="14" textAnchor="middle">0%</text>
            {distribution.values.map((point,i)=><circle key={point.date} cx={x(point.value)} cy={y(i)} r={point.date===selectedDate?4:2.2} className={directionClass(point.value)}><title>{`${point.date}: ${format(point.value,"return")}`}</title></circle>)}
            <line x1="48" x2="652" y1="185" y2="185" className="outcome-axis"/>
            <text x="48" y="210">{format(distribution.low,"return")}</text><text x="652" y="210" textAnchor="end">{format(distribution.high,"return")}</text>
          </svg><figcaption>Each mark is one observed outcome, ordered from lowest (top) to highest (bottom). Horizontal position is return (%); vertical spacing is rank, not time or probability. Zero is the solid reference. All outliers are included.</figcaption></figure>:<p>No complete outcomes are available for this horizon.</p>}
        </div>
        </div>
        <details className="research-events" open={expanded} onToggle={event=>setExpanded(event.currentTarget.open)}><summary>Inspect {events.length} matched {events.length===1?"session":"sessions"}</summary>
          <div className="research-event-controls"><label>Sort events <select value={selection.order} onChange={event=>update({order:event.target.value as ResearchOrder})}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="lowest">Lowest {horizon}D return first</option><option value="highest">Highest {horizon}D return first</option></select></label><span>Inspecting {horizon} stored sessions after each event. Unavailable outcomes sort last.</span></div>
          {selected && <aside ref={eventDetail} tabIndex={-1} id="selected-historical-event" className="research-event-detail" aria-label="Selected historical event">
            <h3>{sessionLabel(selected.date)}</h3><p>Why it matched: {criteria.label} triggered with {direction(criteria.momentumSign)} 20-session return{criteria.returnZSign!==null?` and ${direction(criteria.returnZSign)} return z-score`:""}. Other triggered conditions may differ.</p>
            <dl><div><dt>Event 1D return</dt><dd>{outcome(selected.return1d)}</dd></div><div><dt>20-session return</dt><dd>{outcome(selected.momentum)}</dd></div><div><dt>Return z-score</dt><dd>{format(selected.zScore,"z-score")}</dd></div><div><dt>Volume z-score</dt><dd>{format(selected.volumeZ,"z-score")}</dd></div><div><dt>Relative volume</dt><dd>{format(selected.relativeVolume,"ratio")}</dd></div><div><dt>Volatility percentile</dt><dd>{format(selected.volatility,"percentile")}</dd></div></dl>
            <p>Triggered: {selected.reasons.join(" · ")}</p><p>{horizon}D outcome: {outcome(selected.outcomes[horizon].value)}{selected.outcomes[horizon].reason && ` · ${selected.outcomes[horizon].reason.replaceAll("_"," ")}`}. Outcomes shown here end by {data.asOf}.</p>
            {symbol && origin && (selected.inspectable?<Link prefetch={false} href={eventHref(symbol,selected.date,origin,market,marketDate,screen,watch)}>Open {symbol} as of {selected.date} →</Link>:<p>This event predates or falls outside selectable Market sessions. Its stored evidence remains available here.</p>)}
            <p className="research-note">Opening the event moves the entire page’s cutoff to that date. Later outcomes will no longer appear there; use “Back to historical research” to return to this comparison.</p>
          </aside>}
          <div className="research-event-table" role="region" aria-label="Historical matches" tabIndex={0}><table className="data-table"><caption>Choose a date to inspect its evidence. Returns are measured after the event, through the research cutoff.</caption><thead><tr>{['Session','Event 1D','1D forward','5D forward','20D forward'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{sorted.slice(page*20,page*20+20).map(event=><tr key={event.date} data-selected={selected?.date===event.date}><th scope="row"><button aria-pressed={selected?.date===event.date} aria-controls="selected-historical-event" onClick={()=>{setSelectedDate(event.date);requestAnimationFrame(()=>{eventDetail.current?.focus({preventScroll:true});eventDetail.current?.scrollIntoView({block:"nearest"});});}}>{event.date}</button></th><td>{outcome(event.return1d)}</td>{horizons.map(n=><td key={n} data-selected={horizon===n}>{outcome(event.outcomes[n].value)}</td>)}</tr>)}</tbody></table></div>
          <div className="research-pagination"><button disabled={page===0} onClick={()=>setPage(page-1)}>← Previous events</button><span>{page*20+1}–{Math.min((page+1)*20,events.length)} of {events.length}</span><button disabled={(page+1)*20>=events.length} onClick={()=>setPage(page+1)}>Next events →</button></div>
        </details>
      </>}
    </>}
  </section>;
}

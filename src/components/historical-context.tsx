import Link from "next/link";
import type { HistoricalReport } from "@/lib/historical-context";
import { horizons } from "@/lib/historical-context";
import { formatActivityValue as format } from "@/lib/unusual-activity/formatting";
import { sessionLabel } from "@/lib/session-label";

export function HistoricalContext({report,pointInTime=false}:{report:HistoricalReport;pointInTime?:boolean}) {
  const {criteria,events}=report;
  const direction=(sign:number)=>sign>0?"positive":sign<0?"negative":"zero";
  return <section id="historical-context" aria-labelledby="historical-context-heading" className="scroll-mt-6 border-t border-slate-200 py-4 space-y-3">
    <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="historical-context-heading" className="text-lg font-semibold">Historical context · Similar past events</h2><span className="text-xs text-slate-500">{pointInTime ? "Condition on" : "Current condition"} · {sessionLabel(report.asOf)}</span></div>
    <p className="text-sm text-slate-600">Historical outcomes describe this stock’s past, not a forecast of its next move.</p>
    {pointInTime && <p className="text-sm text-slate-600">As known on {sessionLabel(report.asOf)}: matches and their forward outcomes use only sessions stored through this date, so recent matches may have incomplete horizons. What followed this session is not included.</p>}
    {report.message ? <p role="status" className="text-sm">{report.message}</p> : criteria && <>
      <p className="text-sm"><strong>{events.length} matching sessions</strong> among {report.eligible} evaluable prior sessions. {report.excluded} lack required history or values.</p>
      <p className="text-sm">Match: <strong>{criteria.label}</strong> triggered, {direction(criteria.momentumSign)} 20-session return{criteria.returnZSign!==null ? `, and ${direction(criteria.returnZSign)} return z-score` : ""}.</p>
      <details className="text-sm text-slate-600"><summary>How matches and outcomes work</summary><div className="mt-2 space-y-2 leading-6">
        <p>The first triggered engine rule defines the comparison: Large Price Move, Elevated Volume, High Relative Volume, then Elevated Volatility. Other current reasons need not match. Criteria never widen to produce more results; this is shared-condition matching, not a similarity score.</p>
        <p>Each event uses only information through that session. Outcomes measure closing-price change after 1, 5 or 20 subsequent stored sessions. Incomplete horizons are unavailable. Counts can differ by horizon. The current session is not a historical match.</p>
        <p>Median is the middle outcome; average includes every outcome and can be pulled by outliers. Best and worst show observed spread, not limits on future outcomes. Positive counts exclude zero returns.</p>
        <p>Adjacent events and their outcomes can overlap; observations are not independent. Small samples provide limited context. Similar conditions do not establish causation. Adjusted history may incorporate later provider corrections; missing exchange sessions cannot be inferred from stored observations.</p>
        <p>Stored history: {sessionLabel(report.first)} to {sessionLabel(report.asOf)} · {report.observations} observations.</p>
        <Link className="text-teal-800 underline" href="/learn/glossary#historicalOutcomes">Historical outcomes explained</Link>
      </div></details>
      {events.length===0 ? <p role="status" className="text-sm">No sufficiently similar historical events were found using the current criteria.</p> : <>
        {events.length<5 && <p className="text-sm text-amber-800">Only {events.length} comparable historical events were found. Treat these outcomes as limited historical context.</p>}
        <div className="overflow-x-auto" role="region" aria-label="Historical outcome summaries" tabIndex={0}><table className="data-table w-full text-sm"><caption className="sr-only">Forward price returns among matched historical sessions; each horizon has its own available sample.</caption><thead><tr><th scope="col">Among matched sessions</th>{horizons.map(n=><th key={n} scope="col">{n}D forward</th>)}</tr></thead><tbody>
          {([['Median','median'],['Average','average'],['Worst','worst'],['Best','best']] as const).map(([label,key])=><tr key={key}><th scope="row">{label}</th>{horizons.map(n=><td className="numeric" key={n}>{format(report.summaries[n][key],'return')}</td>)}</tr>)}
          <tr><th scope="row">Positive / available</th>{horizons.map(n=><td className="numeric" key={n}>{report.summaries[n].positive} / {report.summaries[n].count}</td>)}</tr>
        </tbody></table></div>
        <details className="text-sm"><summary>Inspect {events.length} matched sessions</summary><div className="mt-3 max-h-[32rem] overflow-auto" role="region" aria-label="Historical matches" tabIndex={0}><table className="data-table w-full min-w-[1000px]"><caption className="sr-only">Oldest first. Event evidence precedes forward outcomes.</caption><thead><tr>{['Session','Event 1D return','Return z-score','Relative volume','Volatility percentile','Triggered reasons','1D forward','5D forward','20D forward'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{events.map(event=><tr key={event.date}>
          <th scope="row" className="whitespace-nowrap">{sessionLabel(event.date)}</th><td className="numeric">{format(event.metrics.return1d.value,'return')}</td><td className="numeric">{format(event.anomalies.rules.find(r=>r.id==='returnZScore')?.result.value??null,'z-score')}</td><td className="numeric">{format(event.metrics.relativeVolume.value,'ratio')}</td><td className="numeric">{format(event.anomalies.rules.find(r=>r.id==='volatilityPercentile')?.result.value??null,'percentile')}</td><td>{event.anomalies.reasons.map(r=>r.label).join(' · ')}</td>{horizons.map(n=><td className="numeric" key={n}>{format(event.outcomes[n].value,'return')}</td>)}
        </tr>)}</tbody></table></div></details>
      </>}
    </>}
  </section>;
}

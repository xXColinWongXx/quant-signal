import { MarketSelection } from "./exploration";
import { BriefFocus } from "./brief-focus";
import { FreshnessSummary } from "./freshness-summary";
import type { ActivityRow } from "@/lib/unusual-activity/query";
import { ResearchLink as Link } from "@/components/market/exploration";
import { MetricHelp } from "@/components/education/metric-help";
import { SecurityIdentity } from "./security-identity";
import { sessionLabel } from "@/lib/session-label";
import { stockHref } from "@/lib/market-data/sessions";
import { formatActivityValue, type ActivityFormat } from "@/lib/unusual-activity/formatting";
import type { BriefEntry, BriefMetric, DailyBrief } from "@/lib/daily-brief/compare";

const metrics: { key: BriefMetric; title: string; format: ActivityFormat }[] = [
  { key: "relativeVolume", title: "Relative volume", format: "ratio" },
  { key: "returnZScore", title: "Return z-score", format: "z-score" },
  { key: "volatilityPercentile", title: "Volatility percentile", format: "percentile" },
  { key: "return20d", title: "20-session momentum", format: "return" },
];
function TransitionRows({ title, entries, session }: { title: string; entries: BriefEntry[]; session?: string | null }) {
  if (!entries.length) return null;
  const render = (entry: BriefEntry) => <li key={entry.symbol} className="py-3">
    <SecurityIdentity symbol={entry.symbol} name={entry.name} compact session={session} />
    {entry.transition === "cleared" ? <p className="mt-1 text-sm text-slate-600">Previously: {entry.previousReasons.join(" · ")}. No configured conditions met in this session.</p> : <>
      {entry.added.length > 0 && <p className="mt-1 text-sm text-amber-800">New reason: {entry.added.join(" · ")}</p>}
      {entry.removed.length > 0 && <p className="mt-1 text-sm text-slate-600">No longer triggered: {entry.removed.join(" · ")}</p>}
      {!entry.added.length && !entry.removed.length && <p className="mt-1 text-sm text-slate-600">Still triggered: {entry.currentReasons.join(" · ")}</p>}
    </>}
  </li>;
  return <section className="min-w-0"><h3 className="font-semibold">{title} <span className="font-normal text-slate-500">{entries.length}</span></h3>
    <ul className="divide-y divide-slate-200">{entries.slice(0,3).map(render)}</ul>
    {entries.length > 3 && <details className="text-sm"><summary>Show {entries.length-3} more</summary><ul className="divide-y divide-slate-200">{entries.slice(3).map(render)}</ul></details>}
  </section>;
}
export function DailyMarketBrief({ brief, rows = [], compact=false, session, latest }: { brief: DailyBrief; rows?: readonly ActivityRow[]; compact?:boolean; session?: string | null; latest?: string | null }) {
  const { counts } = brief;
  const changedReasons = brief.entries.filter(entry => entry.transition === "persistent" && (entry.added.length || entry.removed.length));
  return <section aria-labelledby="daily-brief-heading" className={`daily-workspace-brief ${compact ? "brief-compact" : ""}`}>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="daily-brief-heading" className="brief-title">Market Brief</h2>
        <p className="mt-1 text-sm text-slate-600">{brief.session && brief.previousSession ? <><time dateTime={brief.session}>{sessionLabel(brief.session)}</time> · compared with <time dateTime={brief.previousSession}>{sessionLabel(brief.previousSession)}</time></> : "Not enough stored sessions to compare yet."}</p>
      </div>
    </header>
    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label="Session transition counts">
      {([['new', 'newly unusual'], ['persistent', 'remain unusual'], ['cleared', 'conditions cleared'], ['normal', 'no conditions in either session'], ['comparisonUnavailable', 'not fully comparable']] as const).map(([filter, label]) => <MarketSelection key={filter} filter={filter}><strong className="numeric">{counts[filter === 'comparisonUnavailable' ? 'unavailable' : filter]}</strong> {label}</MarketSelection>)}
    </div>
    {rows.length>0 && (session ? <HistoricalCoverage rows={rows} session={brief.session} latest={latest ?? null} /> : <FreshnessSummary rows={rows} compact contextSession={brief.session} />)}
    {rows.length===0 && brief.stale > 0 && <p className="text-sm text-amber-900">Freshness needs attention for {brief.stale} tracked stocks. This compares the displayed stored dates, not today’s market.</p>}
    {brief.previousSession && counts.new === 0 && <p className="text-sm text-slate-600">No new anomalies among fully comparable stocks.{counts.unavailable > 0 ? " Incomplete comparisons remain unknown." : ""} Current-session leaders remain below.</p>}
    <BriefFocus session={session} brief={brief} rows={rows} compact={compact} />
    <details className="brief-all"><summary>All session changes</summary>
      <details className="brief-method text-sm text-slate-600"><summary>Comparison method</summary>
        <dl className="mt-2 space-y-2"><div><dt className="font-medium">New anomaly</dt><dd>One or more configured conditions are met in the latest session, but none were met in the previous session.</dd></div>
          <div><dt className="font-medium">Remains unusual</dt><dd>At least one configured condition is met in both sessions. The reasons can change.</dd></div>
          <div><dt className="font-medium">Conditions cleared</dt><dd>Previously flagged, with no configured conditions met now. This describes tested activity—not company health or a recommendation.</dd></div></dl>
        <p className="mt-2">Transitions require all anomaly checks in both sessions. Calculations use stored adjusted history as of each date; later provider corrections cannot be undone. This is not a whole-market summary.</p>
      </details>

    <p className="my-3 text-xs text-slate-600">Comparable current flags are ordered by absolute return z-score, then relative volume, then symbol. A distinct session transition takes the last highlight when available; current extremes fill remaining places. With no transitions, separate metric rankings supply examples. No composite score. Price previews use independent scales.</p>
    <div className="grid gap-5 md:grid-cols-3">
      <TransitionRows title="New unusual activity" entries={brief.entries.filter(entry => entry.transition === "new")} session={session} />
      <TransitionRows title="Changed reasons · still unusual" entries={changedReasons} session={session} />
      <TransitionRows title="Conditions cleared" entries={brief.entries.filter(entry => entry.transition === "cleared")} session={session} />
    </div>
    {Object.values(brief.changes).some(list => list.length > 0) && <div className="border-t border-slate-200 pt-4">
      <h3 className="font-semibold">Largest available changes</h3><p className="mt-1 text-sm text-slate-600">Ranked separately by size of change. A ranking alone is not an anomaly.</p>
      <div className="mt-3 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(metric => {
        const changes = brief.changes[metric.key].filter(change => formatActivityValue(change.before,metric.format) !== formatActivityValue(change.after,metric.format)).slice(0,3);
        return changes.length > 0 && <section key={metric.key} className="min-w-0"><MetricHelp id={metric.key} label={metric.title} />
          <ul className="divide-y divide-slate-200">{changes.map(change => <li key={change.symbol} className="py-3 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><Link className="font-semibold hover:underline" href={stockHref(change.symbol, session)}>{change.symbol}</Link>
              <span className="numeric whitespace-nowrap"><span className="text-slate-500">{formatActivityValue(change.before,metric.format)}</span> → {formatActivityValue(change.after,metric.format)}</span></div>
            <p className="mt-1 text-xs text-slate-500">{metric.key === "returnZScore" ? Math.abs(change.after) > Math.abs(change.before) ? "Farther from its own prior return mean." : Math.abs(change.after) < Math.abs(change.before) ? "Closer to its own prior return mean." : "Same distance from the mean; opposite side." : metric.key === "relativeVolume" ? `${change.after > change.before ? "Higher" : "Lower"} volume relative to each session’s prior average.` : metric.key === "volatilityPercentile" ? `${change.after > change.before ? "Higher" : "Lower"} rank within its own volatility history.` : `${change.after > change.before ? "Higher" : "Lower"} trailing 20-session price return.`}</p>
          </li>)}</ul>
        </section>;
      })}</div>
    </div>}
    <details className="text-sm text-slate-600"><summary>Comparison coverage and unchanged activity</summary><ul className="mt-2 divide-y divide-slate-200">{brief.entries.map(entry => <li key={entry.symbol} className="flex flex-wrap justify-between gap-2 py-2"><Link className="font-medium hover:underline" href={stockHref(entry.symbol, session)}>{entry.symbol}</Link><span>{entry.unavailable ?? (entry.transition === "normal" ? "No conditions met in either session." : entry.transition === "persistent" ? `Remains unusual: ${entry.currentReasons.join(" · ")}` : entry.transition === "new" ? "New anomaly." : "No configured conditions met now.")}</span></li>)}</ul></details>
    </details>
  </section>;
}

/** Historical view: coverage of the selected session replaces latest-refresh freshness, which describes other data. */
function HistoricalCoverage({ rows, session, latest }: { rows: readonly ActivityRow[]; session: string | null; latest: string | null }) {
  const observed = rows.filter(row => !row.failed && session !== null && row.metrics.asOf === session).length;
  const missing = rows.length - observed;
  return <aside aria-label="Historical session coverage" className={`text-sm border-b py-2 ${missing ? "text-amber-900 border-amber-200" : "text-slate-500 border-slate-200"}`}>
    <p>Historical session · {observed} of {rows.length} tracked stocks observed on this date{latest ? <> · stored data runs through {sessionLabel(latest)}</> : null}.</p>
    {missing > 0 && <p className="mt-1">{missing} without an observation on this session remain unavailable here; they are not counted as normal.</p>}
  </aside>;
}

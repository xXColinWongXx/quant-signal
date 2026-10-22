import { MarketDataNotice } from "@/components/market-data-notice";
import Link from "next/link";
import type { ActivityReport } from "@/lib/unusual-activity/query";
import { unavailableMessage } from "@/lib/unusual-activity/formatting";
import { ActivityDashboard } from "./dashboard";
import { MarketLeaders } from "./market-leaders";
import { RetryActivity } from "./retry";

const coverageLabels = { flagged: "Flagged", not_flagged: "No conditions met", incomplete: "No conditions met · incomplete", unavailable: "Unavailable" };

export function ActivityOverview({ report }: { report: ActivityReport }) {
  const { coverage } = report;
  const dates = [...new Set(report.rows.filter((row) => !row.failed && row.anomalies.evaluatedRules > 0).map((row) => row.anomalies.asOf!))].sort();
  return <div className="min-w-0 space-y-8">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-3xl font-semibold tracking-tight">Market</h1><p className="mt-2 text-slate-600">Find what deserves your attention across the tracked universe, then explore the evidence.</p></div>
      <RetryActivity />
    </div>
    <div className="space-y-2 text-sm leading-6 text-slate-600">
      <MarketDataNotice />
      <p>Coverage: {coverage.total} supported securities. This is not a whole-market scan.</p>
      <p>{dates.length ? `Available analysis dates: ${dates[0]}${dates.length > 1 ? ` to ${dates.at(-1)}` : ""}.` : "No analysis dates available."} Conditions describe unusual activity, not predictions or trading recommendations.</p>
    </div>
    <section aria-label="Scan coverage" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <dl className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        {[["Flagged", report.flagged.length], ["With activity analysis", coverage.evaluated], ["Out-of-date histories", report.rows.filter((row) => row.freshness?.status === "stale").length], ["Tracked securities", coverage.total]].map(([label, count]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{count}</dd></div>)}
      </dl>
      {report.status === "partial" && <p className="mt-5 text-sm text-amber-900">Coverage is incomplete: {coverage.evaluated - coverage.complete} securities have partial rule coverage, {coverage.unavailable} cannot be evaluated, and {coverage.failed} failed to load. Missing checks do not mean normal activity.</p>}
      <details className="mt-5 text-sm">
        <summary className="w-fit cursor-pointer rounded font-medium text-teal-800">View data coverage and calculation details</summary>
        <ul className="mt-4 divide-y divide-slate-100">
          {report.rows.map((row) => <li key={row.symbol} className="py-3">
            <div className="flex flex-wrap justify-between gap-2"><Link href={`/stocks/${encodeURIComponent(row.symbol)}`} className="font-medium text-teal-800 underline">{row.symbol} · {row.name}</Link>
              <span className="text-xs text-slate-600">{row.failed ? "Data failed to load" : `${coverageLabels[row.anomalies.status]} · ${row.anomalies.evaluatedRules}/${row.anomalies.rules.length} rules evaluated`}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">{row.failed ? "Refresh to retry this security." : [row.anomalies.asOf ? `Analysis date: ${row.anomalies.asOf}.${row.freshness?.status === "stale" ? " Older session; data is out of date." : ""}` : "History unavailable.", ...new Set(row.anomalies.rules.filter((rule) => rule.status === "unavailable").map((rule) => unavailableMessage(rule.result.reason)))].join(" ")}</p>
          </li>)}
        </ul>
        {!coverage.total && <p className="mt-3 text-slate-500">No securities are configured in the current catalog.</p>}
      </details>
    </section>
    <MarketLeaders rows={report.rows} />
    <h2 className="text-xl font-semibold">Unusual activity</h2>
    {report.flagged.length > 0 ? <ActivityDashboard rows={report.flagged} /> : <section className="rounded-2xl border border-dashed border-slate-300 p-6 sm:p-8">
      <h2 className="text-xl font-semibold">{coverage.evaluated ? "No unusual activity found in available data" : "No securities could be evaluated"}</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">{coverage.evaluated ? "None of the available rule evaluations met an anomaly condition. This does not establish that securities with missing data have normal activity." : "There is not enough valid data to check the configured conditions. See coverage above for details."}</p>
      {report.rows[0] && <Link href={`/stocks/${encodeURIComponent(report.rows[0].symbol)}`} className="mt-4 inline-block text-sm font-medium text-teal-800 underline">Explore stock analysis</Link>}
    </section>}
  </div>;
}

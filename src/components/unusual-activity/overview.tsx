import { FreshnessSummary } from "@/components/market/freshness-summary";
import { DailyMarketBrief } from "@/components/market/daily-brief";
import { ReadingGuide } from "@/components/education/reading-guide";
import { MetricGuide } from "@/components/market/metric-guide";
import { SessionSummary } from "@/components/market/session-summary";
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
  return <div className="market-daily-workspace min-w-0 space-y-5">
    <div className="work-title">
      <div><p className="eyebrow">Discover / The market observatory</p><h1 className="text-2xl font-semibold tracking-tight">Market</h1><p className="mt-2 text-slate-600">Daily movement and historical outliers across tracked stocks.</p></div>
      <RetryActivity />
    </div>
    {report.brief ? <DailyMarketBrief brief={report.brief} rows={report.rows} /> : <FreshnessSummary rows={report.rows} />}
    <SessionSummary report={report} />
    <MarketLeaders rows={report.rows} />
    <div>
    {report.flagged.length > 0 ? <ActivityDashboard rows={report.flagged} showHighlights={false} uniformlyStale={report.rows.length > 0 && report.rows.every(row => row.freshness?.status === "stale")} /> : <section className="panel border-l-4 border-l-teal-800 p-4">
      <h2 className="text-xl font-semibold">{coverage.evaluated ? "No unusual activity found in available data" : "No securities could be evaluated"}</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">{coverage.evaluated ? "No evaluated condition triggered. Explore the session leaders; missing checks remain unknown." : "There is not enough valid data to check the configured conditions. See data coverage below for details."}</p>
      {report.rows[0] && <Link href={`/stocks/${encodeURIComponent(report.rows[0].symbol)}`} className="mt-4 inline-block text-sm font-medium text-teal-800 underline">Explore stock analysis</Link>}
    </section>}
    </div>
    <ReadingGuide page="market" />
    <MetricGuide />
    <MarketDataNotice />
    <section aria-label="Scan coverage" className="border-t border-slate-200 py-3">
      {report.status === "partial" && <p className="mt-5 text-sm text-amber-900">Coverage is incomplete: {coverage.evaluated - coverage.complete} securities have partial rule coverage, {coverage.unavailable} cannot be evaluated, and {coverage.failed} failed to load. Missing checks do not mean normal activity.</p>}
      <details className="text-sm">
        <summary className="w-fit cursor-pointer rounded font-medium text-teal-800">View data coverage and calculation details</summary>
        <ul className="mt-4 divide-y divide-slate-100">
          {report.rows.map((row) => <li key={row.symbol} className="py-3">
            <div className="flex flex-wrap justify-between gap-2"><Link href={`/stocks/${encodeURIComponent(row.symbol)}`} className="font-medium text-teal-800 underline">{row.symbol} · {row.name}</Link>
              <span className="text-xs text-slate-600">{row.failed ? "Data failed to load" : `${coverageLabels[row.anomalies.status]} · ${row.anomalies.evaluatedRules}/${row.anomalies.rules.length} rules evaluated`}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">{row.failed ? "Refresh to retry this security." : [row.anomalies.asOf ? `Analysis date: ${row.anomalies.asOf}.${row.freshness?.status === "stale" ? " Freshness needs attention; the stored session remains visible." : ""}` : "History unavailable.", ...new Set(row.anomalies.rules.filter((rule) => rule.status === "unavailable").map((rule) => unavailableMessage(rule.result.reason)))].join(" ")}</p>
          </li>)}
        </ul>
        {!coverage.total && <p className="mt-3 text-slate-500">No tracked stocks are available to display.</p>}
      </details>
    </section>
  </div>;
}

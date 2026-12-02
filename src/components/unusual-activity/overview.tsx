import { ActivityMap } from "@/components/market/activity-map";
import { activityMap } from "@/lib/unusual-activity/activity-map";
import { FreshnessSummary } from "@/components/market/freshness-summary";
import { DailyMarketBrief } from "@/components/market/daily-brief";
import { SessionSummary } from "@/components/market/session-summary";
import { MarketDataNotice } from "@/components/market-data-notice";
import Link from "next/link";
import type { ActivityReport } from "@/lib/unusual-activity/query";
import { unavailableMessage } from "@/lib/unusual-activity/formatting";
import { ActivityDashboard } from "./dashboard";
import { stockHref, type SessionCatalog, type SessionNavigation } from "@/lib/market-data/sessions";
import { MarketLeaders } from "./market-leaders";

const coverageLabels = { flagged: "Flagged", not_flagged: "No conditions met", incomplete: "No conditions met · incomplete", unavailable: "Unavailable" };

export function ActivityOverview({ report, navigation = null, catalog = null }: { report: ActivityReport; navigation?: SessionNavigation | null; catalog?: SessionCatalog | null }) {
  const { coverage } = report;
  // One analysis session drives every section; historical links carry it to Stock Detail.
  const session = navigation?.historical ? navigation.date : null;
  return <div className="market-daily-workspace archive-page min-w-0">
    <SessionSummary report={report} navigation={navigation} catalog={catalog} />
    <div className="market-sheet">
    <div className="market-discovery-grid">{report.brief ? <DailyMarketBrief brief={report.brief} rows={report.rows} compact session={session} latest={navigation?.latest ?? null} /> : <FreshnessSummary rows={report.rows} />}
    <ActivityMap model={activityMap(report.rows)} session={session} /></div>
    <MarketLeaders rows={report.rows} session={session} />
    <div>
    {report.flagged.length > 0 ? <ActivityDashboard rows={report.flagged} showHighlights={false} uniformlyStale={report.rows.length > 0 && report.rows.every(row => row.freshness?.status === "stale")} session={session} /> : <section className="market-empty">
      <h2 className="text-xl font-semibold">{coverage.evaluated ? "No unusual activity found in available data" : "No securities could be evaluated"}</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">{coverage.evaluated ? "No evaluated condition triggered. Explore the session leaders; missing checks remain unknown." : "There is not enough valid data to check the configured conditions. See data coverage below for details."}</p>
      {report.rows[0] && <Link href={stockHref(report.rows[0].symbol, session)} className="mt-4 inline-block text-sm font-medium text-teal-800 underline">Explore stock analysis</Link>}
    </section>}
    </div>
    <footer className="market-reference"><nav aria-label="Market reference"><Link href="/learn#reading">Reading market activity</Link><Link href="/learn/glossary">Metric definitions</Link></nav>
    <MarketDataNotice />
    <section aria-label="Scan coverage">
      {report.status === "partial" && <p className="mt-5 text-sm text-amber-900">Coverage is incomplete: {coverage.evaluated - coverage.complete} securities have partial rule coverage, {coverage.unavailable} cannot be evaluated, and {coverage.failed} failed to load. Missing checks do not mean normal activity.</p>}
      <details className="text-sm">
        <summary className="w-fit cursor-pointer rounded font-medium text-teal-800">Data coverage</summary>
        <ul className="mt-4 divide-y divide-slate-100">
          {report.rows.map((row) => <li key={row.symbol} className="py-3">
            <div className="flex flex-wrap justify-between gap-2"><Link href={stockHref(row.symbol, session)} className="font-medium text-teal-800 underline">{row.symbol} · {row.name}</Link>
              <span className="text-xs text-slate-600">{row.failed ? "Data failed to load" : `${coverageLabels[row.anomalies.status]} · ${row.anomalies.evaluatedRules}/${row.anomalies.rules.length} rules evaluated`}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">{row.failed ? "Refresh to retry this security." : [row.anomalies.asOf ? `Analysis date: ${row.anomalies.asOf}.${row.freshness?.status === "stale" ? " Freshness needs attention; the stored session remains visible." : ""}` : "History unavailable.", ...new Set(row.anomalies.rules.filter((rule) => rule.status === "unavailable").map((rule) => unavailableMessage(rule.result.reason)))].join(" ")}</p>
          </li>)}
        </ul>
        {!coverage.total && <p className="mt-3 text-slate-500">No tracked stocks are available to display.</p>}
      </details>
    </section>
    </footer>
    </div>
  </div>;
}

import Link from "next/link";
import { ReturnField } from "./return-field";
import { MarketSelection, SelectionStatus } from "./exploration";
import { sessionLabel } from "@/lib/session-label";
import type { ActivityReport } from "@/lib/unusual-activity/query";
import { universeBreadth, sessionReturns } from "@/lib/unusual-activity/breadth";
import { RetryActivity } from "@/components/unusual-activity/retry";
import { type SessionCatalog, type SessionNavigation } from "@/lib/market-data/sessions";
import { SessionNavigator } from "./session-navigator";

export function SessionSummary({ report, navigation, catalog }: { report: ActivityReport; navigation?: SessionNavigation | null; catalog?: SessionCatalog | null }) {
  const breadth = universeBreadth(report.rows);
  const counts = [["Advancing", breadth.advancing, "advancing"], ["Declining", breadth.declining, "declining"], ["Unchanged", breadth.unchanged, "unchanged"], ["Unavailable / other session", breadth.unavailable, "unavailable"]] as const;
  return <section aria-labelledby="market-heading" className="market-opening" data-historical={navigation?.historical ? "true" : undefined}>
    <header className="market-dateline">
      <span>{navigation?.historical ? "Market / Historical session" : "Market / Tracked universe"}</span>
      <span><time dateTime={breadth.session ?? undefined}>{sessionLabel(breadth.session)}</time> · {report.rows.length} tracked US stocks · Daily / EOD</span>
      <RetryActivity />
    </header>
    {navigation && catalog ? <SessionNavigator navigation={navigation} catalog={catalog} /> : <p className="session-nav-missing">Session history is unavailable; showing the latest stored session.</p>}
    <div className="market-reading">
      <h1 id="market-heading">Market</h1>
      <p className="market-count"><strong className="numeric">{report.rows.filter(row => !row.failed && row.anomalies.asOf === breadth.session && row.anomalies.status === "flagged").length}</strong><span>{navigation?.historical ? "flagged as of this session" : "flagged in this session"}<br/>of {report.rows.length} tracked stocks</span></p>
      <dl className="market-breadth" aria-label="Daily price direction, selected session">{counts.map(([label, count, filter]) => <div key={label}><dd><MarketSelection filter={filter} className={`numeric ${label === "Advancing" ? "value-up" : label === "Declining" ? "value-down" : ""}`}><span className="sr-only">{label}: </span>{count}</MarketSelection></dd><dt>{label}</dt></div>)}</dl>
    </div>
    <ReturnField marks={sessionReturns(report.rows)} />
    <SelectionStatus />
    <p className="market-opening-note"><Link href="/learn/glossary#breadth">Daily price direction</Link> counts only finite returns on the analysis session shown. A flag means a configured rule fired; it is not a ranking or a forecast.</p>
  </section>;
}

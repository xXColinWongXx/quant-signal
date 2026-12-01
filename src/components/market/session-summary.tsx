import Link from "next/link";
import type { CSSProperties } from "react";
import { sessionLabel } from "@/lib/session-label";
import type { ActivityReport } from "@/lib/unusual-activity/query";
import { sessionReturns, universeBreadth } from "@/lib/unusual-activity/breadth";
import { RetryActivity } from "@/components/unusual-activity/retry";
import { directionClass } from "@/lib/semantic-colors";

/** One mark per tracked stock's stored 1D return, latest session only. A description of the session, not a signal. */
function SessionField({ report }: { report: ActivityReport }) {
  const marks = sessionReturns(report.rows);
  if (!marks.length) return <p className="session-field-empty">No latest-session returns are available to draw.</p>;
  const bound = Math.max(.01, ...marks.map(mark => Math.abs(mark.value)));
  return <figure className="session-field">
    <div className="session-field-marks" role="img" aria-label={`${marks.length} latest-session daily returns ordered from lowest to highest, ${marks.filter(mark => mark.flagged).length} of them flagged. Largest absolute return ${(bound * 100).toFixed(2)}%.`}>
      {marks.map((mark, index) => <Link key={mark.symbol} href={`/stocks/${encodeURIComponent(mark.symbol)}`} tabIndex={-1} aria-hidden="true" title={`${mark.symbol} · ${(mark.value * 100).toFixed(2)}%${mark.flagged ? " · flagged" : ""}`} className="session-mark" data-flagged={mark.flagged} data-direction={mark.value > 0 ? "up" : mark.value < 0 ? "down" : "flat"} style={{ "--h": `${Math.max(1.5, Math.abs(mark.value) / bound * 100)}%`, "--i": index } as CSSProperties}><span>{mark.symbol}</span></Link>)}
    </div>
    <figcaption><span className={directionClass(marks[0].value)}>{marks[0].symbol} {(marks[0].value * 100 > 0 ? "+" : "")}{(marks[0].value * 100).toFixed(2)}%</span><span>Each mark is one tracked stock’s 1D return, lowest to highest: rises above the line, declines below. Brighter marks are flagged by the anomaly engine.</span><span className={directionClass(marks.at(-1)!.value)}>{marks.at(-1)!.symbol} {(marks.at(-1)!.value * 100 > 0 ? "+" : "")}{(marks.at(-1)!.value * 100).toFixed(2)}%</span></figcaption>
  </figure>;
}

export function SessionSummary({ report }: { report: ActivityReport }) {
  const breadth = universeBreadth(report.rows);
  const counts = [["Advancing", breadth.advancing], ["Declining", breadth.declining], ["Unchanged", breadth.unchanged], ["Unavailable / other session", breadth.unavailable]] as const;
  return <section aria-labelledby="market-heading" className="market-opening">
    <header className="market-dateline">
      <span>Market / Tracked universe</span>
      <span><time dateTime={breadth.session ?? undefined}>{sessionLabel(breadth.session)}</time> · {report.rows.length} tracked US stocks · Daily / EOD</span>
      <RetryActivity />
    </header>
    <div className="market-reading">
      <h1 id="market-heading">Market</h1>
      <p className="market-count"><strong className="numeric">{report.flagged.length}</strong><span>flagged across stored sessions<br/>of {report.rows.length} tracked stocks</span></p>
      <dl className="market-breadth" aria-label="Daily price direction, latest session">{counts.map(([label, count]) => <div key={label}><dd className={`numeric ${label === "Advancing" ? "value-up" : label === "Declining" ? "value-down" : ""}`}>{count}</dd><dt>{label}</dt></div>)}</dl>
    </div>
    <SessionField report={report} />
    <p className="market-opening-note"><Link href="/learn/glossary#breadth">Daily price direction</Link> counts only finite returns on the newest analysis session. A flag means a configured rule fired; it is not a ranking or a forecast.</p>
  </section>;
}

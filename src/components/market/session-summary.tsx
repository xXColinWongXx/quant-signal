import Link from "next/link";
import { sessionLabel } from "@/lib/session-label";
import type { ActivityReport } from "@/lib/unusual-activity/query";
import { universeBreadth } from "@/lib/unusual-activity/breadth";

export function SessionSummary({ report }: { report: ActivityReport }) {
  const breadth = universeBreadth(report.rows);
  const categories = [
    { label:"Advancing", count:breadth.advancing, color:"#527749" },
    { label:"Declining", count:breadth.declining, color:"#b96c48" },
    { label:"Unchanged", count:breadth.unchanged, color:"#abb4a4" },
    { label:"Unavailable / other session", count:breadth.unavailable, color:"#6f776a" },
  ];
  return <section aria-label="Tracked-universe session summary" className="market-pulse">
    <div className="pulse-context"><h2>Market pulse</h2><p>{report.rows.length} tracked stocks · <time dateTime={breadth.session ?? undefined}>{sessionLabel(breadth.session)}</time></p><p><strong className="numeric">{report.flagged.length}</strong> flagged across stored sessions</p></div>
    <div className="pulse-direction"><Link href="/learn/glossary#breadth">Daily price direction</Link><div className="pulse-breadth-bar" aria-hidden="true">{categories.map(category => <span key={category.label} style={{background:category.color,width:`${report.rows.length ? category.count/report.rows.length*100:0}%`}} />)}</div>
      <dl>{categories.map(category => <div key={category.label}><dd className="numeric">{category.count}</dd><dt>{category.label}</dt></div>)}</dl>
    </div>
  </section>;
}

import type { ActivityReport } from "@/lib/unusual-activity/query";
import { universeBreadth } from "@/lib/unusual-activity/breadth";

export function SessionSummary({ report }: { report: ActivityReport }) {
  const breadth = universeBreadth(report.rows);
  const categories = [
    { label: "Advancing", count: breadth.advancing, color: "bg-teal-700" },
    { label: "Declining", count: breadth.declining, color: "bg-red-600" },
    { label: "Unchanged", count: breadth.unchanged, color: "bg-slate-500" },
    { label: "Unavailable / other session", count: breadth.unavailable, color: "bg-slate-200" },
  ];
  return <section aria-label="Tracked-universe session summary" className="panel">
    <div className="grid gap-5 p-4 lg:grid-cols-[1fr_2fr]">
      <div><p className="eyebrow">Tracked universe · daily session</p><p className="mt-1 text-xl font-semibold numeric">{breadth.session ?? "Session unavailable"}</p><p className="mt-1 text-xs text-slate-500">{report.rows.length} securities · Daily / EOD · {report.flagged.length} flagged across available sessions · not a whole-market scan</p><p className="mt-1 text-xs text-slate-500">{report.rows.filter(row => row.freshness?.status === "stale").length} out-of-date histories · {report.coverage.failed} failed loads</p></div>
      <div><div className="flex h-2 overflow-hidden rounded-sm" aria-hidden="true">{categories.map(category => <span key={category.label} className={category.color} style={{ width: `${report.rows.length ? category.count / report.rows.length * 100 : 0}%` }} />)}</div>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{categories.map(category => <div key={category.label}><dt className="text-xs text-slate-500">{category.label}</dt><dd className="text-xl font-semibold numeric">{category.count}</dd></div>)}</dl></div>
    </div>
  </section>;
}

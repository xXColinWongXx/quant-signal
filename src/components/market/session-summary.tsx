import { MetricHelp } from "@/components/education/metric-help";

import { sessionLabel } from "@/lib/session-label";
import type { ActivityReport } from "@/lib/unusual-activity/query";
import { universeBreadth } from "@/lib/unusual-activity/breadth";
export function SessionSummary({ report }: { report: ActivityReport }) {
  const breadth = universeBreadth(report.rows);
  const categories = [{label:"Advancing",count:breadth.advancing,color:"#a6c593"},{label:"Declining",count:breadth.declining,color:"#e2a382"},{label:"Unchanged",count:breadth.unchanged,color:"#c2c9b8"},{label:"Unavailable / other session",count:breadth.unavailable,color:"#687c60"}];
  const label = sessionLabel(breadth.session);
  return <section aria-label="Tracked-universe session summary" className="pulse-strip market-pulse">
    <div><p className="eyebrow">Market Pulse · Daily / EOD</p><p className="pulse-stat"><time dateTime={breadth.session ?? undefined}>{label}</time></p><p className="text-[11px] text-slate-500">{report.rows.length} tracked stocks · not the whole market</p></div>
    <div><p className="eyebrow">Unusual activity</p><p className="pulse-stat text-amber-800">{report.flagged.length}<span className="ml-2 text-xs font-normal text-slate-500">flagged</span></p><p className="text-[11px] text-slate-500">Across available sessions</p></div>
    <div><div className="mb-3 flex items-center justify-between"><div className="eyebrow"><MetricHelp id="breadth" label="Tracked-stock breadth" /></div><span className="text-[10px] text-slate-500">1D direction</span></div><div className="pulse-breadth-bar flex gap-0.5 overflow-hidden" aria-hidden="true">{categories.map(category => <span key={category.label} style={{background:category.color,width:`${report.rows.length ? category.count/report.rows.length*100:0}%`}} />)}</div><dl className="mt-3 grid grid-cols-4 gap-2">{categories.map(category => <div key={category.label}><dd className="numeric text-lg font-semibold" style={{color:category.color==="#687c60"?"#b5c4aa":category.color}}>{category.count}</dd><dt className="text-[10px] text-slate-500">{category.label}</dt></div>)}</dl></div>
  </section>;
}

import type { ActivityReport } from "@/lib/unusual-activity/query";
import { universeBreadth } from "@/lib/unusual-activity/breadth";
export function SessionSummary({ report }: { report: ActivityReport }) {
  const breadth = universeBreadth(report.rows);
  const categories = [{label:"Advancing",count:breadth.advancing,color:"#64d8b0"},{label:"Declining",count:breadth.declining,color:"#ed7c8c"},{label:"Unchanged",count:breadth.unchanged,color:"#8394a1"},{label:"Unavailable / other session",count:breadth.unavailable,color:"#344550"}];
  const label = breadth.session ? new Intl.DateTimeFormat("en-US", {weekday:"short",month:"short",day:"numeric",timeZone:"UTC"}).format(new Date(`${breadth.session}T12:00:00Z`)) : "Unavailable";
  return <section aria-label="Tracked-universe session summary" className="pulse-strip">
    <div><p className="eyebrow">Latest stored session · Daily / EOD</p><p className="pulse-stat"><time dateTime={breadth.session ?? undefined}>{label}</time></p><p className="text-[11px] text-slate-500">{report.rows.length} tracked securities · not the whole market</p></div>
    <div><p className="eyebrow">Unusual activity</p><p className="pulse-stat text-amber-800">{report.flagged.length}<span className="ml-2 text-xs font-normal text-slate-500">flagged</span></p><p className="text-[11px] text-slate-500">Across available sessions</p></div>
    <div><div className="mb-3 flex items-center justify-between"><p className="eyebrow">Universe breadth</p><span className="text-[10px] text-slate-500">1D direction</span></div><div className="flex h-2 gap-0.5 overflow-hidden rounded-sm" aria-hidden="true">{categories.map(category => <span key={category.label} style={{background:category.color,width:`${report.rows.length ? category.count/report.rows.length*100:0}%`}} />)}</div><dl className="mt-3 grid grid-cols-4 gap-2">{categories.map(category => <div key={category.label}><dd className="numeric text-lg font-semibold" style={{color:category.color==="#344550"?"#a0afba":category.color}}>{category.count}</dd><dt className="text-[10px] text-slate-500">{category.label}</dt></div>)}</dl></div>
  </section>;
}

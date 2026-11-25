import { sessionLabel } from "@/lib/session-label";
import type { ActivityRow } from "@/lib/unusual-activity/query";

/** Aggregate existing row metadata; never performs a refresh or an additional query. */
export function FreshnessSummary({rows,compact=false,contextSession}:{rows:readonly ActivityRow[];compact?:boolean;contextSession?:string|null}) {
  const dates=[...new Set(rows.flatMap(row=>row.freshness?.latestSession ? [row.freshness.latestSession] : []))].sort();
  const failed=rows.filter(row=>row.freshness?.refreshFailed).length;
  const never=rows.filter(row=>row.freshness?.lastAttempt===null && !row.freshness.refreshFailed).length;
  const stale=rows.filter(row=>row.freshness?.status==='stale' && !row.freshness.refreshFailed && row.freshness.lastAttempt!==null).length;
  const unavailable=rows.filter(row=>row.failed || !row.freshness || row.freshness.status==='unavailable').length;
  const attention=rows.length===0 || failed+never+stale+unavailable>0;
  return <aside aria-label="Stored market data freshness" className={`text-sm border-b py-2 ${attention?'text-amber-900 border-amber-200':'text-slate-500 border-slate-200'}`}>
    {!(compact && dates.length===1 && dates[0]===contextSession) && <p>Latest stored session{dates.length>1?'s':''} · {dates.length ? dates.length>1 ? `${sessionLabel(dates[0])} – ${sessionLabel(dates.at(-1)!)}` : sessionLabel(dates[0]) : 'Unavailable'}</p>}
    {attention ? <p className="mt-1">{[failed?`${failed} failed refreshes`:null,never?`${never} without a recorded refresh attempt`:null,stale?`${stale} stale histories without a recorded refresh failure`:null,unavailable?`${unavailable} unavailable histories or freshness records`:null].filter(Boolean).join(' · ') || 'No stored freshness records'}. Showing stored evidence, not today’s market.</p> : <p className="text-xs">{compact ? "Daily / EOD data · within the freshness window" : "Refreshes are within the freshness window · Daily / EOD, not live quotes."}</p>}
  </aside>;
}

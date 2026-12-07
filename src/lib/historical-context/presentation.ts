import type { HistoricalReport, Horizon, MatchCriteria, OutcomeSummary } from "./index.ts";
import type { MetricResult } from "../metrics/types.ts";
import { isSessionDate } from "../market-data/sessions.ts";

export const conditionIds = ["returnZScore", "volumeZScore", "relativeVolume", "volatilityPercentile"] as const;
export type ResearchOrder = "newest" | "oldest" | "lowest" | "highest";
export type ResearchSelection = { condition: string; horizon: Horizon; order: ResearchOrder };
export function researchSelection(query: { get(name: string): string | null }): ResearchSelection {
  const condition = query.get("condition") ?? "";
  const horizon = query.get("horizon");
  const order = query.get("order");
  return { condition: conditionIds.some(id => id === condition) ? condition : "", horizon: horizon === "1" ? 1 : horizon === "20" ? 20 : 5,
    order: order === "oldest" || order === "lowest" || order === "highest" ? order : "newest" };
}
export function selectionParams(selection: ResearchSelection): URLSearchParams {
  return new URLSearchParams({condition:selection.condition,horizon:String(selection.horizon),order:selection.order});
}
export function researchOrigin(date: string, selection: ResearchSelection): string {
  const params=selectionParams(selection); params.set("date",date); return params.toString();
}
/** Return destinations are rebuilt as same-security routes, never accepted as arbitrary URLs. Market, Screener and Watchlist context ride along unchanged and are re-validated where they are read. */
export function researchReturnHref(symbol: string, raw: unknown, market?: string, marketDate?: string | null, screen?: string, watch?: string): string | null {
  if (typeof raw !== "string" || raw.length > 300) return null;
  const input=new URLSearchParams(raw),date=input.get("date");
  if (!date || !isSessionDate(date)) return null;
  const params=selectionParams(researchSelection(input)); params.set("date",date);
  if(market) params.set("market",market);
  if(marketDate && isSessionDate(marketDate)) params.set("marketDate",marketDate);
  if(screen) params.set("screen",screen);
  if(watch) params.set("watch",watch);
  return `/stocks/${encodeURIComponent(symbol)}?${params}#historical-context`;
}
export function eventHref(symbol:string, date:string, origin:string, market?:string, marketDate?:string|null, screen?:string, watch?:string):string {
  const params=new URLSearchParams({date,research:origin});
  if(market) params.set("market",market);
  if(marketDate && isSessionDate(marketDate)) params.set("marketDate",marketDate);
  if(screen) params.set("screen",screen);
  if(watch) params.set("watch",watch);
  return `/stocks/${encodeURIComponent(symbol)}?${params}#price-history`;
}
export type ResearchEvent = { date:string; return1d:number|null; momentum:number|null; zScore:number|null; volumeZ:number|null; relativeVolume:number|null; volatility:number|null; reasons:string[]; outcomes:Record<Horizon,MetricResult>; inspectable:boolean };
export type ResearchComparison = { criteria:MatchCriteria; eligible:number; excluded:number; dates:string[]; summaries:Record<Horizon,OutcomeSummary> };
export type ResearchData = { asOf:string|null; first:string|null; observations:number; message:string|null; comparisons:ResearchComparison[]; events:ResearchEvent[] };
/** Deduplicate common events and omit full metric/configuration snapshots from the client payload. */
export function researchData(reports:HistoricalReport[], supported?:ReadonlySet<string>):ResearchData {
  const first=reports[0];
  const events=new Map<string,ResearchEvent>();
  const comparisons=reports.flatMap(report=>report.criteria ? [{criteria:report.criteria,eligible:report.eligible,excluded:report.excluded,dates:report.events.map(event=>event.date),summaries:report.summaries}] : []);
  for(const report of reports) for(const event of report.events) if(!events.has(event.date)) {
    const rule=(id:string)=>event.anomalies.rules.find(rule=>rule.id===id)?.result.value??null;
    events.set(event.date,{date:event.date,return1d:event.metrics.return1d.value,momentum:event.metrics.return20d.value,zScore:rule("returnZScore"),volumeZ:rule("volumeZScore"),relativeVolume:event.metrics.relativeVolume.value,volatility:rule("volatilityPercentile"),reasons:event.anomalies.reasons.map(rule=>rule.label),outcomes:event.outcomes,inspectable:supported?.has(event.date)??true});
  }
  return {asOf:first.asOf,first:first.first,observations:first.observations,message:first.message,comparisons,events:[...events.values()]};
}
export function sortEvents(events:readonly ResearchEvent[],horizon:Horizon,order:ResearchOrder):ResearchEvent[] {
  return [...events].sort((a,b)=>{
    if(order==="oldest")return a.date.localeCompare(b.date);
    if(order==="newest")return b.date.localeCompare(a.date);
    const av=a.outcomes[horizon].value,bv=b.outcomes[horizon].value;
    if(av===null && bv!==null)return 1;if(bv===null && av!==null)return -1;
    return (av!==null && bv!==null ? (order==="lowest"?av-bv:bv-av):0)||b.date.localeCompare(a.date);
  });
}
/** Exact empirical ranks, not bins or a fitted model. Full extents include every outlier and zero. */
export function outcomeDistribution(events:readonly ResearchEvent[],horizon:Horizon) {
  const values=events.flatMap(event=>event.outcomes[horizon].value===null?[]:[{date:event.date,value:event.outcomes[horizon].value!}]).filter(point=>Number.isFinite(point.value)).sort((a,b)=>a.value-b.value||a.date.localeCompare(b.date));
  const low=Math.min(0,...values.map(point=>point.value)),high=Math.max(0,...values.map(point=>point.value));
  return {values,low,high:high===low?low+0.01:high};
}

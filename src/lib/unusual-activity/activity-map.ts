import type { ActivityRow } from './query.ts';
import { universeBreadth } from './breadth.ts';
export type ActivityPoint = {symbol:string; name:string; z:number; volume:number; dailyReturn:number|null; reasons:string[]; flagged:boolean; incomplete:boolean};
/** Presentation projection only. Compare one session, never convert missing evidence to zero. */
export function activityMap(rows:readonly ActivityRow[]) {
 const session=universeBreadth(rows).session;
 const points:ActivityPoint[]=rows.flatMap(row=>{
  const z=row.anomalies.rules.find(rule=>rule.id==='returnZScore')?.result.value;
  const volume=row.metrics.relativeVolume.value;
  if(row.failed || !session || row.metrics.asOf!==session || row.anomalies.asOf!==session || z==null || volume==null || !Number.isFinite(z) || !Number.isFinite(volume) || volume<0) return [];
  return [{symbol:row.symbol,name:row.name,z,volume,dailyReturn:row.metrics.return1d.value,reasons:row.anomalies.reasons.map(r=>r.label),flagged:row.anomalies.status==='flagged',incomplete:row.anomalies.evaluatedRules<row.anomalies.rules.length}];
 }).sort((a,b)=>Math.abs(b.z)-Math.abs(a.z)||b.volume-a.volume||a.symbol.localeCompare(b.symbol));
 return {session,points,excluded:rows.length-points.length,xBound:Math.max(3,...points.map(p=>Math.ceil(Math.abs(p.z)))),yBound:Math.max(2,...points.map(p=>Math.ceil(p.volume)))};
}

import type { ActivityRow } from "../unusual-activity/query.ts";
import type { DailyBrief, BriefEntry, BriefMetric } from "./compare.ts";
import { formatActivityValue, type ActivityFormat } from "../unusual-activity/formatting.ts";

export type BriefFocus = { entry: BriefEntry; category: string; metric: BriefMetric | null };
const formats: Record<BriefMetric, ActivityFormat> = {
  returnZScore: "z-score", relativeVolume: "ratio",
  volatilityPercentile: "percentile", return20d: "return",
};

/** Editorial ordering only; never changes anomaly qualification or underlying values. */
export function prioritizeBrief(brief: DailyBrief, limit = 3, rows: readonly ActivityRow[] = []): BriefFocus[] {
  if (limit <= 0) return [];
  const priority = (entry: BriefEntry) => {
    if (entry.transition === "new") return 0;
    if (entry.transition === "persistent" && entry.added.length) return 1;
    if (entry.transition === "cleared") return 2;
    if (entry.transition === "persistent" && entry.removed.length) return 3;
    return 4;
  };
  const delta = (symbol: string) => {
    const change = brief.changes.returnZScore.find(change => change.symbol === symbol);
    return change ? Math.abs(change.after - change.before) : 0;
  };
  // Lexicographic editorial priority, not an anomaly score. Only same-session,
  // fully comparable flags are eligible for the current-evidence ordering.
  const eligible = rows.filter(row => !row.failed && row.metrics.asOf === brief.session && row.anomalies.asOf === brief.session && row.anomalies.status === "flagged");
  const z = (row: ActivityRow) => { const value=row.anomalies.rules.find(rule=>rule.id==="returnZScore")?.result.value; return value != null && Number.isFinite(value) ? Math.abs(value) : -1; };
  const extreme = [...eligible].sort((a,b)=>z(b)-z(a)||(b.metrics.relativeVolume.value??-Infinity)-(a.metrics.relativeVolume.value??-Infinity)||a.symbol.localeCompare(b.symbol))
    .flatMap(row=>{
      const entry=brief.entries.find(e=>e.symbol===row.symbol && (e.transition==="new"||e.transition==="persistent"));
      if(!entry) return [];
      const change=brief.changes.returnZScore.find(c=>c.symbol===row.symbol);
      const intensified=entry.transition==="persistent" && change && Math.abs(change.after)>Math.abs(change.before);
      return [{entry,category:entry.transition==="new"?"Newly unusual":intensified?"Persistent · deviation increased":"Persistent unusual activity",metric:null} as BriefFocus];
    });
  const entries = brief.entries.filter(entry => priority(entry) < 4).sort((a, b) =>
    priority(a) - priority(b) || delta(b.symbol) - delta(a.symbol) || a.symbol.localeCompare(b.symbol));
  const transitions: BriefFocus[] = entries.slice(0, limit).map(entry => ({
    entry,
    category: entry.transition === "new" ? "Newly unusual" : entry.transition === "cleared"
      ? "Conditions cleared" : entry.added.length ? "New reasons" : "Reasons cleared",
    metric: null,
  }));
  // Lead with measured deviation, not novelty. Reserve the last place for a
  // distinct transition so a session change is not buried by repeated rankings.
  const result: BriefFocus[] = extreme.slice(0, Math.max(1, limit - 1));
  const transition = transitions.find(item => !result.some(other => other.entry.symbol === item.entry.symbol));
  if (transition && result.length < limit) result.push(transition);
  for (const item of [...extreme, ...transitions]) {
    if (result.length >= limit) break;
    if (!result.some(other => other.entry.symbol === item.entry.symbol)) result.push(item);
  }
  // Quiet sessions use separate existing rankings, excluding changes invisible at display precision.
  if (!result.length) for (const metric of ["returnZScore", "relativeVolume", "volatilityPercentile", "return20d"] as const) {
    for (const change of brief.changes[metric]) {
      if (formatActivityValue(change.before, formats[metric]) === formatActivityValue(change.after, formats[metric])) continue;
      const entry = brief.entries.find(entry => entry.symbol === change.symbol);
      if (entry && entry.transition !== "unavailable" && !result.some(item => item.entry.symbol === entry.symbol)) {
        result.push({ entry, category: "Metric change · not an anomaly claim", metric });
        break;
      }
    }
    if (result.length >= limit) break;
  }
  return result;
}

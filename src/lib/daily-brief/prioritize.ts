import type { DailyBrief, BriefEntry, BriefMetric } from "./compare.ts";
import { formatActivityValue, type ActivityFormat } from "../unusual-activity/formatting.ts";

export type BriefFocus = { entry: BriefEntry; category: string; metric: BriefMetric | null };
const formats: Record<BriefMetric, ActivityFormat> = {
  returnZScore: "z-score", relativeVolume: "ratio",
  volatilityPercentile: "percentile", return20d: "return",
};

/** Editorial ordering only; never changes anomaly qualification or underlying values. */
export function prioritizeBrief(brief: DailyBrief, limit = 3): BriefFocus[] {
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
  const entries = brief.entries.filter(entry => priority(entry) < 4).sort((a, b) =>
    priority(a) - priority(b) || delta(b.symbol) - delta(a.symbol) || a.symbol.localeCompare(b.symbol));
  const result: BriefFocus[] = entries.slice(0, limit).map(entry => ({
    entry,
    category: entry.transition === "new" ? "Newly unusual" : entry.transition === "cleared"
      ? "Conditions cleared" : entry.added.length ? "New reasons" : "Reasons cleared",
    metric: null,
  }));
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

import { calculateMetrics, type MetricSnapshot } from "../metrics/index.ts";
import { calculateAnomalies, type AnomalySnapshot } from "../anomalies/index.ts";
import type { PricePoint } from "../market-data/prices.ts";
import type { ActivityRow } from "../unusual-activity/query.ts";
import { universeBreadth } from "../unusual-activity/breadth.ts";

export type Transition = "new" | "persistent" | "cleared" | "normal" | "unavailable";
export type BriefMetric = "relativeVolume" | "returnZScore" | "volatilityPercentile" | "return20d";
export type MetricChange = { symbol: string; name: string; before: number; after: number };
export type BriefEntry = {
  symbol: string; name: string; transition: Transition; unavailable: string | null;
  added: string[]; removed: string[]; currentReasons: string[]; previousReasons: string[];
};
export type DailyBrief = {
  session: string | null; previousSession: string | null;
  entries: BriefEntry[]; counts: Record<Transition, number>;
  changes: Record<BriefMetric, MetricChange[]>; stale: number;
};

/** Unknown rules are never evidence that an anomaly appeared or cleared. */
export function anomalyTransition(previous: AnomalySnapshot, current: AnomalySnapshot): Pick<BriefEntry, "transition" | "added" | "removed"> {
  const complete = (snapshot: AnomalySnapshot) => snapshot.rules.length > 0 && snapshot.evaluatedRules === snapshot.rules.length;
  if (!complete(previous) || !complete(current)) return { transition: "unavailable", added: [], removed: [] };
  const was = previous.status === "flagged", is = current.status === "flagged";
  return {
    transition: is ? was ? "persistent" : "new" : was ? "cleared" : "normal",
    added: current.reasons.filter(reason => !previous.reasons.some(old => old.id === reason.id)).map(reason => reason.label),
    removed: previous.reasons.filter(reason => !current.reasons.some(next => next.id === reason.id)).map(reason => reason.label),
  };
}
function values(metrics: MetricSnapshot, anomalies: AnomalySnapshot): Record<BriefMetric, number | null> {
  return {
    relativeVolume: metrics.relativeVolume.value, return20d: metrics.return20d.value,
    returnZScore: anomalies.rules.find(rule => rule.id === "returnZScore")?.result.value ?? null,
    volatilityPercentile: anomalies.rules.find(rule => rule.id === "volatilityPercentile")?.result.value ?? null,
  };
}
/** Current snapshots are reused. Only the preceding state is calculated here. */
export function compareSessions(rows: readonly ActivityRow[], histories: ReadonlyMap<string, readonly PricePoint[]>, context?: { session: string | null; previousSession: string | null }): DailyBrief {
  const session = context ? context.session : universeBreadth(rows).session;
  const dates = rows.filter(row => !row.failed).flatMap(row => (histories.get(row.symbol) ?? []).map(point => point.date));
  const previousSession = context ? context.previousSession : session ? dates.filter(date => date < session).sort().at(-1) ?? null : null;
  const changes: DailyBrief["changes"] = { relativeVolume: [], returnZScore: [], volatilityPercentile: [], return20d: [] };
  const entries = rows.map((row): BriefEntry => {
    const history = histories.get(row.symbol) ?? [];
    const entry: BriefEntry = { symbol: row.symbol, name: row.name, transition: "unavailable", unavailable: null,
      added: [], removed: [], currentReasons: row.anomalies.reasons.map(reason => reason.label), previousReasons: [] };
    if (row.failed) return { ...entry, unavailable: "Data could not be loaded." };
    if (!session || !previousSession) return { ...entry, unavailable: "Two stored sessions are required." };
    if (row.metrics.asOf !== session || !history.some(point => point.date === session)) return { ...entry, unavailable: "Latest comparison session is missing." };
    if (!history.some(point => point.date === previousSession)) return { ...entry, unavailable: "Previous comparison session is missing." };
    const prior = history.filter(point => point.date <= previousSession);
    const metrics = calculateMetrics(prior, previousSession);
    const anomalies = calculateAnomalies(prior, previousSession);
    const before = values(metrics, anomalies), after = values(row.metrics, row.anomalies);
    for (const key of Object.keys(changes) as BriefMetric[]) {
      const a = before[key], b = after[key];
      if (a !== null && b !== null && Number.isFinite(a) && Number.isFinite(b) && a !== b && Number.isFinite(b - a)) {
        changes[key].push({ symbol: row.symbol, name: row.name, before: a, after: b });
      }
    }
    const transition = anomalyTransition(anomalies, row.anomalies);
    return { ...entry, ...transition, previousReasons: anomalies.reasons.map(reason => reason.label),
      unavailable: transition.transition === "unavailable" ? "Some anomaly checks lack sufficient valid history in one or both sessions." : null };
  });
  for (const list of Object.values(changes)) list.sort((a,b) => Math.abs(b.after-b.before)-Math.abs(a.after-a.before) || a.symbol.localeCompare(b.symbol));
  const counts: DailyBrief["counts"] = { new: 0, persistent: 0, cleared: 0, normal: 0, unavailable: 0 };
  for (const entry of entries) counts[entry.transition]++;
  return { session, previousSession, entries, counts, changes, stale: rows.filter(row => row.freshness?.status === "stale").length };
}

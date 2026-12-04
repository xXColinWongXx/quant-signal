import { calculateMetrics, type MetricSnapshot } from "../metrics/index.ts";
import { observationWindow, mean } from "../metrics/history.ts";
import { calculateReturn } from "../metrics/returns.ts";
import { metricResult, unavailable, type MetricObservation, type MetricResult } from "../metrics/types.ts";
import { calculateAnomalies, classifyAnomalies, defaultAnomalyConfig, type AnomalySnapshot, type AnomalyRule, type AnomalyConfig } from "../anomalies/index.ts";
import { zScore } from "../anomalies/z-scores.ts";
import { percentileRank } from "../anomalies/percentiles.ts";
import type { AnomalyResult } from "../anomalies/types.ts";

export const horizons = [1, 5, 20] as const;
export type Horizon = typeof horizons[number];
export type HistoricalState = { date: string; metrics: MetricSnapshot; anomalies: AnomalySnapshot };
export type MatchCriteria = { reason: AnomalyRule["id"]; label: string; momentumSign: number; returnZSign: number | null };
export type HistoricalEvent = HistoricalState & { outcomes: Record<Horizon, MetricResult> };
export type OutcomeSummary = { count: number; median: number | null; average: number | null; positive: number; worst: number | null; best: number | null };
export type HistoricalReport = {
  asOf: string | null; first: string | null; observations: number; criteria: MatchCriteria | null;
  message: string | null; eligible: number; excluded: number; events: HistoricalEvent[];
  summaries: Record<Horizon, OutcomeSummary>;
};

/** Each rolling metric is calculated once; baselines reuse prior results, never later values. */
export function reconstructStates(history: readonly MetricObservation[], config: AnomalyConfig = defaultAnomalyConfig): HistoricalState[] {
  const ordered = [...history].sort((a,b) => a.date.localeCompare(b.date));
  if (!ordered.length || !observationWindow(ordered, ordered.at(-1)!.date, 1).observations) return [];
  const returns: MetricResult[] = [], volumes: MetricResult[] = [], volatilities: MetricResult[] = [];
  const baseline = (series: MetricResult[], count: number, percentile = false): AnomalyResult => {
    if (series.length < count + 1) return unavailable("insufficient_history");
    const window = series.slice(-count-1);
    const invalid = window.find(item => item.value === null);
    if (invalid?.value === null) return invalid;
    const values = window.map(item => item.value!);
    return percentile ? percentileRank(values.at(-1)!, values.slice(0,-1)) : zScore(values.at(-1)!, values.slice(0,-1));
  };
  return ordered.map((point,i) => {
    const metrics = calculateMetrics(ordered.slice(Math.max(0,i-49),i+1),point.date);
    returns.push(metrics.return1d);volatilities.push(metrics.volatility20d);
    volumes.push(point.volume == null ? unavailable("missing_volume") : !Number.isFinite(point.volume) || point.volume < 0 ? unavailable("invalid_volume") : metricResult(point.volume));
    const anomalies = classifyAnomalies({
      returnZScore: baseline(returns, config.returnLookback),
      volumeZScore: baseline(volumes, config.volumeLookback),
      relativeVolume: metrics.relativeVolume,
      volatilityPercentile: baseline(volatilities, config.volatilityLookback, true),
    },point.date,config);
    return {date:point.date,metrics,anomalies};
  });
}
export function matchCriteria(state: HistoricalState, reason?: AnomalyRule["id"]): MatchCriteria | null {
  const primary = reason === undefined ? state.anomalies.reasons[0] : state.anomalies.reasons.find(rule => rule.id === reason);
  const momentum = state.metrics.return20d.value;
  if (!primary || momentum === null || !Number.isFinite(momentum) || primary.result.value === null) return null;
  return {reason:primary.id,label:primary.label,momentumSign:Math.sign(momentum),returnZSign:primary.id === "returnZScore" ? Math.sign(primary.result.value) : null};
}
export function matchesCriteria(state: HistoricalState, criteria: MatchCriteria): boolean | null {
  const rule=state.anomalies.rules.find(item=>item.id===criteria.reason);
  const momentum=state.metrics.return20d.value;
  if (!rule || rule.status === "unavailable" || rule.result.value === null || momentum === null || !Number.isFinite(momentum)) return null;
  return rule.status === "triggered" && Math.sign(momentum) === criteria.momentumSign && (criteria.returnZSign === null || Math.sign(rule.result.value) === criteria.returnZSign);
}
export function summarizeOutcomes(values: readonly (number | null)[]): OutcomeSummary {
  const available=values.filter((value): value is number=>value!==null && Number.isFinite(value)).sort((a,b)=>a-b);
  const count=available.length, middle=Math.floor(count/2);
  return {count,median:count ? count%2 ? available[middle] : mean([available[middle-1],available[middle]]) : null,
    average:count ? mean(available) : null,positive:available.filter(value=>value>0).length,worst:available[0]??null,best:available.at(-1)??null};
}
/** Horizons count stored trading observations. Missing closes are not skipped or filled. */
export function forwardOutcomes(history: readonly MetricObservation[], index: number): Record<Horizon, MetricResult> {
  const outcome=(n:Horizon)=>history[index+n] ? calculateReturn(history.slice(index,index+n+1),n,history[index+n].date) : unavailable("insufficient_history");
  return {1:outcome(1),5:outcome(5),20:outcome(20)};
}
export function historicalContext(history: readonly MetricObservation[], asOf: string | null, suppliedCurrent?: Pick<HistoricalState, "metrics" | "anomalies">): HistoricalReport {
  return historicalComparisons(history, asOf, suppliedCurrent, false)[0];
}

/** Reconstruct once for all triggered conditions; qualification and outcomes stay identical to the default report. */
export function historicalComparisons(history: readonly MetricObservation[], asOf: string | null, suppliedCurrent?: Pick<HistoricalState, "metrics" | "anomalies">, allConditions = true): HistoricalReport[] {
  const ordered=history.filter(point=>asOf!==null && point.date<=asOf).sort((a,b)=>a.date.localeCompare(b.date));
  const empty:HistoricalReport={asOf,first:ordered[0]?.date??null,observations:ordered.length,criteria:null,message:null,eligible:0,excluded:0,events:[],summaries:{1:summarizeOutcomes([]),5:summarizeOutcomes([]),20:summarizeOutcomes([])}};
  if (!asOf || !observationWindow(ordered,asOf,1).observations) return [{...empty,message:"A valid stored session and unique dated history are required."}];
  const depth=Math.max(50,defaultAnomalyConfig.returnLookback+2,defaultAnomalyConfig.volumeLookback+1,defaultAnomalyConfig.volatilityLookback+21);
  const tail=ordered.slice(-depth);
  const current:HistoricalState = suppliedCurrent?.metrics.asOf === asOf && suppliedCurrent.anomalies.asOf === asOf
    ? {date:asOf,...suppliedCurrent}
    : {date:asOf,metrics:calculateMetrics(tail,asOf),anomalies:calculateAnomalies(tail,asOf)};
  const defaultCriteria=matchCriteria(current);
  if (!defaultCriteria) return [{...empty,message:current.anomalies.status === "not_flagged" ? "No current anomaly condition is triggered. No historical match search is applied." : "Current anomaly or 20-session momentum evidence is insufficient to define a historical comparison."}];
  const states=reconstructStates(ordered.slice(0,-1),current.anomalies.config);
  const outcomes = new Map<number, Record<Horizon, MetricResult>>();
  const criteriaList = allConditions ? current.anomalies.reasons.map(rule => matchCriteria(current, rule.id)).filter((criteria): criteria is MatchCriteria => criteria !== null) : [defaultCriteria];
  return criteriaList.map(criteria => {
  let eligible=0,excluded=0;
  const events:HistoricalEvent[]=[];
  // Qualification never reads forward outcomes. The current session is always excluded.
  for(let i=0;i<states.length;i++) {
    const matches=matchesCriteria(states[i],criteria);
    if(matches===null){excluded++;continue;}
    eligible++;
    if(matches) {
      if (!outcomes.has(i)) outcomes.set(i, forwardOutcomes(ordered,i));
      events.push({...states[i],outcomes:outcomes.get(i)!});
    }
  }
  return {...empty,criteria,eligible,excluded,events,summaries:{1:summarizeOutcomes(events.map(e=>e.outcomes[1].value)),5:summarizeOutcomes(events.map(e=>e.outcomes[5].value)),20:summarizeOutcomes(events.map(e=>e.outcomes[20].value))}};
  });
}

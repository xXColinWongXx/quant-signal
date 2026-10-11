import type { MetricObservation } from "../metrics/types.ts";
import { historicalBaseline } from "./baselines.ts";
import type { AnomalyResult } from "./types.ts";

/** Midpoint empirical rank on a 0–100 scale, using prior values only. */
export function percentileRank(current: number, prior: readonly number[]): AnomalyResult {
  if (prior.length < 2) return { value: null, reason: "insufficient_history" };
  if (![current, ...prior].every(Number.isFinite)) return { value: null, reason: "non_finite_result" };
  let below = 0;
  let equal = 0;
  for (const value of prior) {
    if (value < current) below += 1;
    else if (value === current) equal += 1;
  }
  return { value: 100 * (below + equal / 2) / prior.length, reason: null };
}

/** Compare today's 20-return volatility with N prior rolling volatility observations. */
export function volatilityPercentile(history: readonly MetricObservation[], asOf: string, lookback = 60): AnomalyResult {
  const baseline = historicalBaseline(history, asOf, lookback, "volatility");
  return baseline.reason !== null ? { value: null, reason: baseline.reason } : percentileRank(baseline.current, baseline.prior);
}

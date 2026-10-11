import { mean } from "../metrics/history.ts";
import { sampleDeviation } from "../metrics/statistics.ts";
import { metricResult, type MetricObservation } from "../metrics/types.ts";
import { historicalBaseline } from "./baselines.ts";
import type { AnomalyResult } from "./types.ts";

export function zScore(current: number, prior: readonly number[]): AnomalyResult {
  if (prior.length < 2) return { value: null, reason: "insufficient_history" };
  if (![current, ...prior].every(Number.isFinite)) return { value: null, reason: "non_finite_result" };
  const scale = prior.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  if (scale === 0) return { value: null, reason: "zero_standard_deviation" };
  // Normalize before subtracting so a large baseline does not overflow intermediate statistics.
  const scaled = prior.map((value) => value / scale);
  const deviation = sampleDeviation(scaled);
  if (deviation === 0) return { value: null, reason: "zero_standard_deviation" };
  return metricResult((current / scale - mean(scaled)) / deviation);
}

export function returnZScore(history: readonly MetricObservation[], asOf: string, lookback = 60): AnomalyResult {
  const baseline = historicalBaseline(history, asOf, lookback, "return");
  return baseline.reason !== null ? { value: null, reason: baseline.reason } : zScore(baseline.current, baseline.prior);
}

export function volumeZScore(history: readonly MetricObservation[], asOf: string, lookback = 20): AnomalyResult {
  const baseline = historicalBaseline(history, asOf, lookback, "volume");
  return baseline.reason !== null ? { value: null, reason: baseline.reason } : zScore(baseline.current, baseline.prior);
}

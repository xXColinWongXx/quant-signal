import { relativeVolume } from "../metrics/relative-volume.ts";
import { metricResult, type MetricObservation } from "../metrics/types.ts";
import { returnZScore, volumeZScore } from "./z-scores.ts";
import { volatilityPercentile } from "./percentiles.ts";
import type { AnomalyResult } from "./types.ts";

export const defaultAnomalyConfig = Object.freeze({
  returnLookback: 60, volumeLookback: 20, volatilityLookback: 60,
  returnZThreshold: 2, volumeZThreshold: 2, relativeVolumeThreshold: 2, volatilityPercentileThreshold: 80,
});
export type AnomalyConfig = typeof defaultAnomalyConfig;
export type AnomalyMeasurements = {
  returnZScore: AnomalyResult; volumeZScore: AnomalyResult;
  relativeVolume: AnomalyResult; volatilityPercentile: AnomalyResult;
};
export type AnomalyRule = {
  id: keyof AnomalyMeasurements;
  label: string;
  status: "triggered" | "not_triggered" | "unavailable";
  result: AnomalyResult;
  threshold: number;
  absolute: boolean;
  unit: string;
  baseline: string;
};
export type AnomalySnapshot = {
  asOf: string | null;
  config: AnomalyConfig;
  status: "flagged" | "not_flagged" | "incomplete" | "unavailable";
  evaluatedRules: number;
  rules: AnomalyRule[];
  reasons: AnomalyRule[];
};

function configuration(overrides: Partial<AnomalyConfig>): AnomalyConfig {
  const config = { ...defaultAnomalyConfig, ...overrides };
  for (const key of ["returnLookback", "volumeLookback", "volatilityLookback"] as const) {
    if (!Number.isSafeInteger(config[key]) || config[key] < 2) throw new RangeError(`${key} must be an integer of at least 2.`);
  }
  for (const key of ["returnZThreshold", "volumeZThreshold", "relativeVolumeThreshold"] as const) {
    if (!Number.isFinite(config[key]) || config[key] <= 0) throw new RangeError(`${key} must be finite and positive.`);
  }
  if (!Number.isFinite(config.volatilityPercentileThreshold) || config.volatilityPercentileThreshold < 0 || config.volatilityPercentileThreshold > 100) {
    throw new RangeError("Volatility percentile threshold must be between 0 and 100.");
  }
  return config;
}

export function classifyAnomalies(measurements: AnomalyMeasurements, asOf: string | null, overrides: Partial<AnomalyConfig> = {}): AnomalySnapshot {
  const config = configuration(overrides);
  const rule = (id: keyof AnomalyMeasurements, label: string, threshold: number, absolute: boolean, unit: string, baseline: string): AnomalyRule => {
    const input = measurements[id];
    const result = input.value === null ? input : metricResult(input.value);
    const status = result.value === null ? "unavailable" : (absolute ? Math.abs(result.value) : result.value) >= threshold ? "triggered" : "not_triggered";
    return { id, label, threshold, absolute, unit, baseline, result, status };
  };
  const rules = [
    rule("returnZScore", "Large Price Move", config.returnZThreshold, true, "σ", `${config.returnLookback} prior daily returns; sample standard deviation`),
    rule("volumeZScore", "Elevated Volume", config.volumeZThreshold, false, "σ", `${config.volumeLookback} prior session volumes; sample standard deviation`),
    rule("relativeVolume", "High Relative Volume", config.relativeVolumeThreshold, false, "x", "Mean of 20 prior session volumes"),
    rule("volatilityPercentile", "Elevated Volatility", config.volatilityPercentileThreshold, false, "percentile", `${config.volatilityLookback} prior rolling 20-day volatility values; midpoint rank`),
  ];
  const reasons = rules.filter((item) => item.status === "triggered");
  const evaluatedRules = rules.filter((item) => item.status !== "unavailable").length;
  return { asOf, config, rules, reasons, evaluatedRules,
    status: reasons.length ? "flagged" : evaluatedRules === rules.length ? "not_flagged" : evaluatedRules ? "incomplete" : "unavailable" };
}

/** No database/provider/UI dependencies; each rule is evaluated independently. */
export function calculateAnomalies(history: readonly MetricObservation[], asOf: string | null, overrides: Partial<AnomalyConfig> = {}): AnomalySnapshot {
  const config = configuration(overrides);
  if (asOf === null) {
    const missing: AnomalyResult = { value: null, reason: history.length ? "missing_evaluation_date" : "insufficient_history" };
    return classifyAnomalies({ returnZScore: missing, volumeZScore: missing, relativeVolume: missing, volatilityPercentile: missing }, asOf, config);
  }
  return classifyAnomalies({
    returnZScore: returnZScore(history, asOf, config.returnLookback),
    volumeZScore: volumeZScore(history, asOf, config.volumeLookback),
    relativeVolume: relativeVolume(history, asOf),
    volatilityPercentile: volatilityPercentile(history, asOf, config.volatilityLookback),
  }, asOf, config);
}

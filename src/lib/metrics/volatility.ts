import { closeIssue, mean, observationWindow } from "./history.ts";
import { metricResult, unavailable, type MetricObservation, type MetricResult } from "./types.ts";

/** Sample SD (n-1) of 20 simple returns ending at t, annualized by sqrt(252). */
export function realizedVolatility(history: readonly MetricObservation[], asOf: string): MetricResult {
  const window = observationWindow(history, asOf, 21);
  if (!window.observations) return unavailable(window.reason);
  const issue = closeIssue(window.observations);
  if (issue) return unavailable(issue);
  const returns = window.observations.slice(1).map((point, i) => point.close! / window.observations[i].close! - 1);
  if (returns.some((value) => !Number.isFinite(value))) return unavailable("non_finite_result");
  const scale = Math.max(...returns.map(Math.abs));
  if (scale === 0) return metricResult(0);
  // Scale before squaring so a finite standard deviation does not require
  // representing the much larger unscaled sum of squares.
  const scaled = returns.map((value) => value / scale);
  const average = mean(scaled);
  const squaredDeviations = scaled.reduce((sum, value) => sum + (value - average) ** 2, 0);
  const sampleDeviation = Math.sqrt(squaredDeviations / (returns.length - 1)) * scale;
  return metricResult(sampleDeviation * Math.sqrt(252));
}

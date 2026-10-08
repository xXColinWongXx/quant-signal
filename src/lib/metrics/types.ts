/** One supplied session. Callers must use one consistent price basis (prefer adjusted closes). */
export type MetricObservation = {
  date: string; // ISO YYYY-MM-DD, independent of a provider or exchange calendar.
  close: number | null;
  volume?: number | null;
};

export type UnavailableReason =
  | "insufficient_history"
  | "invalid_date"
  | "duplicate_date"
  | "missing_evaluation_date"
  | "missing_close"
  | "invalid_close"
  | "missing_volume"
  | "invalid_volume"
  | "zero_volume_baseline"
  | "non_finite_result";

export type MetricResult =
  | { value: number; reason: null }
  | { value: null; reason: UnavailableReason };

export function unavailable(reason: UnavailableReason): MetricResult {
  return { value: null, reason };
}

/** Never expose NaN/Infinity as a metric; do not round calculation results. */
export function metricResult(value: number): MetricResult {
  return Number.isFinite(value) ? { value, reason: null } : unavailable("non_finite_result");
}

import type { MetricObservation, UnavailableReason } from "./types.ts";

type ObservationWindow =
  | { observations: readonly MetricObservation[]; reason: null }
  | { observations: null; reason: UnavailableReason };

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Sort a copy, exclude future observations, and never fill or skip sessions. */
export function observationWindow(
  history: readonly MetricObservation[],
  asOf: string,
  count: number,
): ObservationWindow {
  if (!Number.isInteger(count) || count < 1) throw new RangeError("Window must be a positive integer.");
  if (!isDate(asOf) || history.some((point) => !isDate(point.date))) {
    return { observations: null, reason: "invalid_date" };
  }
  const eligible = history.filter((point) => point.date <= asOf).sort((a, b) => a.date.localeCompare(b.date));
  if (eligible.some((point, index) => index > 0 && point.date === eligible[index - 1].date)) {
    return { observations: null, reason: "duplicate_date" };
  }
  if (!eligible.length) return { observations: null, reason: "insufficient_history" };
  if (eligible[eligible.length - 1].date !== asOf) {
    return { observations: null, reason: "missing_evaluation_date" };
  }
  if (eligible.length < count) return { observations: null, reason: "insufficient_history" };
  return { observations: eligible.slice(-count), reason: null };
}

export function closeIssue(observations: readonly MetricObservation[]): UnavailableReason | null {
  for (const point of observations) {
    if (point.close == null) return "missing_close";
    if (!Number.isFinite(point.close) || point.close <= 0) return "invalid_close";
  }
  return null;
}

/** Incremental mean avoids overflowing a sum of large positive prices/volumes. */
export function mean(values: readonly number[]): number {
  let result = 0;
  for (let i = 0; i < values.length; i += 1) result += (values[i] - result) / (i + 1);
  return result;
}

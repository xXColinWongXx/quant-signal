import { closeIssue, observationWindow } from "./history.ts";
import { metricResult, unavailable, type MetricObservation, type MetricResult } from "./types.ts";

/** Decimal close(t) / close(t - sessions) - 1; requires sessions + 1 observations. */
export function calculateReturn(history: readonly MetricObservation[], sessions: 1 | 5 | 20, asOf: string): MetricResult {
  if (![1, 5, 20].includes(sessions)) throw new RangeError("Return period must be 1, 5, or 20 sessions.");
  const window = observationWindow(history, asOf, sessions + 1);
  if (!window.observations) return unavailable(window.reason);
  const issue = closeIssue(window.observations);
  if (issue) return unavailable(issue);
  const first = window.observations[0].close!;
  const last = window.observations[sessions].close!;
  return metricResult(last / first - 1);
}

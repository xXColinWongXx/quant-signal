import { closeIssue, mean, observationWindow } from "./history.ts";
import { metricResult, unavailable, type MetricObservation, type MetricResult } from "./types.ts";

/** Arithmetic mean of the latest 20 or 50 closes, including the evaluation session. */
export function simpleMovingAverage(history: readonly MetricObservation[], sessions: 20 | 50, asOf: string): MetricResult {
  if (![20, 50].includes(sessions)) throw new RangeError("Moving average period must be 20 or 50 sessions.");
  const window = observationWindow(history, asOf, sessions);
  if (!window.observations) return unavailable(window.reason);
  const issue = closeIssue(window.observations);
  if (issue) return unavailable(issue);
  return metricResult(mean(window.observations.map((point) => point.close!)));
}

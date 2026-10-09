import { mean, observationWindow } from "./history.ts";
import { metricResult, unavailable, type MetricObservation, type MetricResult } from "./types.ts";

/** volume(t) / mean(volume(t-20 ... t-1)); current volume is never in the baseline. */
export function relativeVolume(history: readonly MetricObservation[], asOf: string): MetricResult {
  const window = observationWindow(history, asOf, 21);
  if (!window.observations) return unavailable(window.reason);
  for (const point of window.observations) {
    if (point.volume == null) return unavailable("missing_volume");
    if (!Number.isFinite(point.volume) || point.volume < 0) return unavailable("invalid_volume");
  }
  const baseline = mean(window.observations.slice(0, 20).map((point) => point.volume!));
  if (baseline === 0) return unavailable("zero_volume_baseline");
  return metricResult(window.observations[20].volume! / baseline);
}

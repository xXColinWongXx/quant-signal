import { observationWindow } from "../metrics/history.ts";
import { calculateReturn } from "../metrics/returns.ts";
import { realizedVolatility } from "../metrics/volatility.ts";
import type { MetricObservation, UnavailableReason } from "../metrics/types.ts";

export type Baseline = { current: number; prior: number[]; reason: null } | { current: null; prior: null; reason: UnavailableReason };
export type BaselineKind = "return" | "volume" | "volatility";

/** Current value plus exactly N preceding values. Rolling windows may overlap, never include future data. */
export function historicalBaseline(history: readonly MetricObservation[], asOf: string, count: number, kind: BaselineKind): Baseline {
  if (!Number.isSafeInteger(count) || count < 2) throw new RangeError("Baseline must contain at least two prior observations.");
  const warmup = kind === "return" ? 1 : kind === "volatility" ? 20 : 0;
  const window = observationWindow(history, asOf, count + 1 + warmup);
  if (!window.observations) return { current: null, prior: null, reason: window.reason };
  const observations = window.observations;
  const values: number[] = [];
  for (let i = warmup; i < observations.length; i += 1) {
    if (kind === "volume") {
      const volume = observations[i].volume;
      if (volume == null) return { current: null, prior: null, reason: "missing_volume" };
      if (!Number.isFinite(volume) || volume < 0) return { current: null, prior: null, reason: "invalid_volume" };
      values.push(volume);
    } else {
      const slice = observations.slice(i - warmup, i + 1);
      const result = kind === "return" ? calculateReturn(slice, 1, observations[i].date) : realizedVolatility(slice, observations[i].date);
      if (result.value === null) return { current: null, prior: null, reason: result.reason };
      values.push(result.value);
    }
  }
  return { current: values[values.length - 1], prior: values.slice(0, -1), reason: null };
}

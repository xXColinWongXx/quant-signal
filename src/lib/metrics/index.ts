import { calculateReturn } from "./returns.ts";
import { simpleMovingAverage } from "./moving-averages.ts";
import { relativeVolume } from "./relative-volume.ts";
import { realizedVolatility } from "./volatility.ts";
import { unavailable, type MetricObservation, type MetricResult } from "./types.ts";

export type MetricSnapshot = {
  asOf: string | null;
  return1d: MetricResult;
  return5d: MetricResult;
  return20d: MetricResult;
  sma20: MetricResult;
  sma50: MetricResult;
  relativeVolume: MetricResult;
  volatility20d: MetricResult;
};

/** Provider-neutral entry point. Pass complete daily history, not a chart's visible range. */
export function calculateMetrics(history: readonly MetricObservation[], asOf: string | null): MetricSnapshot {
  if (asOf === null) {
    const missing = unavailable(history.length ? "missing_evaluation_date" : "insufficient_history");
    return { asOf, return1d: missing, return5d: missing, return20d: missing, sma20: missing, sma50: missing, relativeVolume: missing, volatility20d: missing };
  }
  return {
    asOf,
    return1d: calculateReturn(history, 1, asOf),
    return5d: calculateReturn(history, 5, asOf),
    return20d: calculateReturn(history, 20, asOf),
    sma20: simpleMovingAverage(history, 20, asOf),
    sma50: simpleMovingAverage(history, 50, asOf),
    relativeVolume: relativeVolume(history, asOf),
    volatility20d: realizedVolatility(history, asOf),
  };
}

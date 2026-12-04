import { pricesForTimeframe, type PricePoint, type Timeframe } from "./prices.ts";
import { simpleMovingAverage } from "../metrics/moving-averages.ts";
import { calculateReturn } from "../metrics/returns.ts";
import { relativeVolume } from "../metrics/relative-volume.ts";
import { historicalBaseline } from "../anomalies/baselines.ts";
import { mean, observationWindow } from "../metrics/history.ts";
import { directionColors } from "../semantic-colors.ts";
export type ChartRange = Timeframe | "YTD" | "ALL";
/** Presentation windows are anchored to supplied history, never invented sessions. */
export function chartWindow(history: PricePoint[], range: ChartRange): PricePoint[] {
  if (range === "ALL") return history;
  if (range === "YTD") { const year = history.at(-1)?.date.slice(0, 4); return history.filter(point => point.date.startsWith(`${year}-`)); }
  return pricesForTimeframe(history, range);
}
/** Whitespace entries preserve null observations rather than inserting prices or volumes. */
export function chartSeries(history: PricePoint[]) {
  return {
    line: history.map(point => !validChartPrice(point.close) ? { time: point.date } : { time: point.date, value: point.close }),
    candles: history.map(point => !validCandle(point) ? { time: point.date } : { time: point.date, open: point.open!, high: point.high!, low: point.low!, close: point.close! }),
    volume: history.map(point => point.volume == null || !Number.isFinite(point.volume) || point.volume < 0 ? { time: point.date } : { time: point.date, value: point.volume, color: validChartPrice(point.open) && validChartPrice(point.close) ? point.close >= point.open ? directionColors.volume.up : directionColors.volume.down : directionColors.volume.unknown }),
  };
}

export function validChartPrice(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value) && value > 0;
}
export function validCandle(point: PricePoint): boolean {
  return [point.open, point.high, point.low, point.close].every(validChartPrice)
    && point.low! <= Math.min(point.open!, point.close!) && point.high! >= Math.max(point.open!, point.close!) && point.low! <= point.high!;
}
/** Full supplied history supplies the warm-up; the visible range never becomes a baseline. */
export function chartMovingAverage(history: PricePoint[], visible: PricePoint[], sessions: 20 | 50) {
  // Validate/order once, then give the unchanged engine each complete local
  // window. Exceptional histories retain the engine's per-date error semantics.
  const latest = history.map(point => point.date).sort().at(-1);
  const prepared = latest && history.length ? observationWindow(history, latest, history.length).observations : null;
  const indices = new Map(prepared?.map((point, index) => [point.date, index]));
  return visible.map(point => {
    const index = indices.get(point.date);
    const input = prepared && index !== undefined ? prepared.slice(Math.max(0, index - sessions + 1), index + 1) : history;
    const result = simpleMovingAverage(input, sessions, point.date);
    return result.value === null ? { time: point.date } : { time: point.date, value: result.value };
  });
}
export function volumeReference(history: readonly { date: string; volume?: number | null }[], date: string) {
  const baseline = historicalBaseline(history.map(point => ({ ...point, close: null })), date, 20, 'volume');
  return { value: baseline.prior ? mean(baseline.prior) : null, reason: baseline.reason };
}
export function chartObservation(history: PricePoint[], date: string) {
  return { dailyReturn: calculateReturn(history, 1, date), relativeVolume: relativeVolume(history, date),
    volumeBaseline: volumeReference(history, date), sma20: simpleMovingAverage(history, 20, date), sma50: simpleMovingAverage(history, 50, date) };
}

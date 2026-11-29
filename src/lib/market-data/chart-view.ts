import { pricesForTimeframe, type PricePoint, type Timeframe } from "./prices.ts";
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
    line: history.map(point => point.close === null ? { time: point.date } : { time: point.date, value: point.close }),
    candles: history.map(point => point.open == null || point.high == null || point.low == null || point.close === null ? { time: point.date } : { time: point.date, open: point.open, high: point.high, low: point.low, close: point.close }),
    volume: history.map(point => point.volume == null ? { time: point.date } : { time: point.date, value: point.volume, color: point.open != null && point.close != null ? point.close >= point.open ? directionColors.volume.up : directionColors.volume.down : directionColors.volume.unknown }),
  };
}

import { pricesForTimeframe, type PricePoint } from "./prices.ts";
/** Calendar-month preview, bounded for serialization; retain nulls and source dates. */
export function sparklineHistory(history: PricePoint[]): PricePoint[] {
  return pricesForTimeframe(history, "1M").slice(-32).map(({ date, close }) => ({ date, close }));
}
/** Coordinate selection only: no interpolation or synthetic prices. */
export function nearestChartIndex(history: PricePoint[], fraction: number): number {
  if (history.length < 2) return 0;
  const start = Date.parse(history[0].date), end = Date.parse(history.at(-1)!.date);
  const target = start + Math.max(0, Math.min(1, fraction)) * (end - start);
  return history.reduce((best, point, index) => Math.abs(Date.parse(point.date) - target) < Math.abs(Date.parse(history[best].date) - target) ? index : best, 0);
}

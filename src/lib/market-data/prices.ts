export type PricePoint = { date: string; close: number | null; volume?: number | null; open?: number | null; high?: number | null; low?: number | null };
export type StockPrices = {
  currency: string;
  source: "twelve-data" | "demo";
  freshness?: { status: "current" | "stale" | "unavailable"; lastSuccess: string | null; latestSession: string | null; refreshFailed?: boolean; lastAttempt?: string | null; checkedThrough?: string | null };
  quote: { price: number; previousClose: number | null; asOf: string } | null;
  history: PricePoint[];
};
export type Timeframe = "1M" | "3M" | "6M" | "1Y";

// Anchor to the latest supplied observation, not today's date. This also works
// with delayed data. Windows use calendar months with month-end clamping.
export function pricesForTimeframe(history: PricePoint[], timeframe: Timeframe): PricePoint[] {
  if (!history.length) return [];
  const end = new Date(`${history[history.length - 1].date}T00:00:00Z`);
  const months = { "1M": 1, "3M": 3, "6M": 6, "1Y": 12 }[timeframe];
  const cutoff = new Date(end);
  cutoff.setUTCDate(1);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  const lastDay = new Date(Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0)).getUTCDate();
  cutoff.setUTCDate(Math.min(end.getUTCDate(), lastDay));
  const start = cutoff.toISOString().slice(0, 10);
  return history.filter((point) => point.date >= start);
}

export function dailyChange(quote: StockPrices["quote"]) {
  if (!quote || quote.previousClose === null || quote.previousClose <= 0) return null;
  const amount = quote.price - quote.previousClose;
  return { amount, percent: amount / quote.previousClose * 100 };
}

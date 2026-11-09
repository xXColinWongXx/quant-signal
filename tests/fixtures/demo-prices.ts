import type { StockPrices, PricePoint } from "../../src/lib/market-data/prices.ts";

// Synthetic UI fixtures only: these are NOT historical market observations.
// Fixed dates keep demos reproducible. Weekdays do not model exchange holidays.
// Replace this service with a provider adapter when live data is introduced.
export async function getStockPrices(symbol: string): Promise<StockPrices> {
  const base = ({ AAPL: 180, MSFT: 360 } as Record<string, number>)[symbol.toUpperCase()];
  if (!base) return { currency: "USD", source: "demo", quote: null, history: [] };

  const history: (PricePoint & { close: number })[] = [];
  const end = Date.UTC(2026, 9, 2);
  let index = 0;
  for (let time = Date.UTC(2025, 9, 2); time <= end; time += 86_400_000) {
    const date = new Date(time);
    if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue;
    const close = Number((base + index * 0.08 + Math.sin(index / 9) * base * 0.035 + Math.cos(index / 3) * 1.8).toFixed(2));
    history.push({ date: date.toISOString().slice(0, 10), close });
    index += 1;
  }
  const latest = history[history.length - 1];
  return {
    currency: "USD",
    source: "demo",
    quote: { price: latest.close, previousClose: history[history.length - 2].close, asOf: latest.date },
    history,
  };
}

export async function getStockPricesBatch(symbols: readonly string[]) {
  const results = await Promise.allSettled([...new Set(symbols)].map(getStockPrices));
  return new Map([...new Set(symbols)].map((symbol, index) => [symbol, results[index]]));
}

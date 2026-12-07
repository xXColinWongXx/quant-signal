import { activityHistoryDepth } from "../market-data/batch.ts";
import { compareSessions, type BriefEntry } from "../daily-brief/compare.ts";
import type { PricePoint } from "../market-data/prices.ts";
import { calculateAnomalies, type AnomalySnapshot } from "../anomalies/index.ts";
import { getStockPricesBatch } from "../market-data/service.ts";
import type { StockPrices } from "../market-data/prices.ts";
import { calculateMetrics, type MetricSnapshot } from "../metrics/index.ts";
import type { Stock } from "../stocks/catalog.ts";

export type WatchlistRow = Stock & {
  price: number | null;
  currency: string;
  priceAsOf: string | null;
  metrics: MetricSnapshot;
  anomalies: AnomalySnapshot;
  dataError: boolean;
  freshness?: StockPrices["freshness"];
  monitoring?: BriefEntry;
  recentCloses?: PricePoint[];
};

/** Fetch each unique symbol once per request, including symbols shared by several lists. */
export async function watchlistRows(items: Stock[], loadPrices?: (symbol: string) => Promise<StockPrices>, loadBatch: (symbols: readonly string[]) => Promise<Map<string, PromiseSettledResult<StockPrices>>> = symbols => getStockPricesBatch(symbols, activityHistoryDepth + 1), sessions?: readonly string[]): Promise<WatchlistRow[]> {
  const unique = [...new Map(items.map((item) => [item.symbol, item])).values()];
  if (!unique.length) return [];
  let batch: Map<string, PromiseSettledResult<StockPrices>> | null = null;
  if (!loadPrices) {
    try { batch = await loadBatch(unique.map(({ symbol }) => symbol)); }
    catch { batch = new Map(unique.map(({ symbol }) => [symbol, { status: "rejected", reason: new Error("Market data unavailable.") } as const])); }
  }
  const histories = new Map<string, PricePoint[]>();
  const rows: WatchlistRow[] = await Promise.all(unique.map(async (stock) => {
    try {
      const settled = batch?.get(stock.symbol);
      let data: StockPrices;
      if (loadPrices) data = await loadPrices(stock.symbol);
      else if (settled?.status === "fulfilled") data = settled.value;
      else throw new Error("Market data unavailable.");
      histories.set(stock.symbol, data.history);
      const asOf = data.history.reduce<string | null>((latest, point) => latest === null || point.date > latest ? point.date : latest, null);
      const price = data.quote?.price;
      return {
        ...stock,
        price: price !== undefined && Number.isFinite(price) && price > 0 ? price : null,
        currency: data.currency,
        priceAsOf: data.quote?.asOf ?? null,
        metrics: calculateMetrics(data.history, asOf),
        anomalies: calculateAnomalies(data.history, asOf),
        dataError: false,
        freshness: data.freshness,
      };
    } catch {
      // A failed symbol must not hide the user's other saved securities.
      return { ...stock, price: null, currency: "USD", priceAsOf: null, metrics: calculateMetrics([], null), anomalies: calculateAnomalies([], null), dataError: true };
    }
  }));
  const dates = sessions ?? [...new Set([...histories.values()].flatMap(history => history.map(point => point.date)))].sort();
  const session = dates.at(-1) ?? null, previousSession = dates.at(-2) ?? null;
  const brief = compareSessions(rows.map(row => ({ ...row, failed: row.dataError })), histories, { session, previousSession });
  return rows.map((row, index) => {
    const history = new Map((histories.get(row.symbol) ?? []).map(point => [point.date, point.close]));
    return { ...row, monitoring: brief.entries[index], recentCloses: dates.slice(-20).map(date => ({ date, close: history.get(date) ?? null })) };
  });
}

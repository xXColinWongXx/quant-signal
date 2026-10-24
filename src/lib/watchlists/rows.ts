import { calculateAnomalies, type AnomalySnapshot } from "../anomalies/index.ts";
import { getStockPrices } from "../market-data/service.ts";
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
};

/** Fetch each unique symbol once per request, including symbols shared by several lists. */
export async function watchlistRows(items: Stock[], loadPrices: (symbol: string) => Promise<StockPrices> = getStockPrices): Promise<WatchlistRow[]> {
  const unique = [...new Map(items.map((item) => [item.symbol, item])).values()];
  return Promise.all(unique.map(async (stock) => {
    try {
      const data = await loadPrices(stock.symbol);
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
}

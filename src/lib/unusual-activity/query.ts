import { compareSessions, type DailyBrief } from "../daily-brief/compare.ts";
import { calculateAnomalies, type AnomalySnapshot } from "../anomalies/index.ts";
import { calculateMetrics, type MetricSnapshot } from "../metrics/index.ts";
import { getStockPrices } from "../market-data/service.ts";
import { sparklineHistory } from "../market-data/chart-history.ts";
import type { PricePoint } from "../market-data/prices.ts";
import type { StockPrices } from "../market-data/prices.ts";
import { listStocks, type Stock } from "../stocks/catalog.ts";

export type ActivityRow = Stock & {
  price: number | null;
  currency: string;
  priceAsOf: string | null;
  metrics: MetricSnapshot;
  anomalies: AnomalySnapshot;
  failed: boolean;
  sparkline?: PricePoint[];
  freshness?: StockPrices["freshness"];
};
export type ActivityReport = {
  brief?: DailyBrief;
  rows: ActivityRow[];
  flagged: ActivityRow[];
  status: "ready" | "partial" | "error";
  coverage: { total: number; evaluated: number; complete: number; unavailable: number; failed: number };
};

/** Batch stored universe data by default; evaluate each symbol independently. */
export async function getUnusualActivity(
  universe?: readonly Stock[],
  loadPrices: (symbol: string) => Promise<StockPrices> = getStockPrices,
  options: { brief?: boolean } = {},
): Promise<ActivityReport> {
  if (universe === undefined && loadPrices === getStockPrices) {
    const { loadSupportedPrices, activityHistoryDepth } = await import("../market-data/batch.ts");
    const batch = await loadSupportedPrices(options.brief ? activityHistoryDepth + 1 : activityHistoryDepth);
    return getUnusualActivity(batch.universe, async symbol => {
      const result = batch.prices.get(symbol);
      if (!result || result.status === "rejected") throw new Error("Market data unavailable.");
      return result.value;
    }, options);
  }
  const unique = [...new Map((universe ?? await listStocks()).map((stock) => [stock.symbol, stock])).values()];
  const histories = new Map<string, PricePoint[]>();
  const rows = await Promise.all(unique.map(async (stock): Promise<ActivityRow> => {
    try {
      const data = await loadPrices(stock.symbol);
      if (options.brief) histories.set(stock.symbol, data.history);
      const asOf = data.history.reduce<string | null>((latest, point) => latest === null || point.date > latest ? point.date : latest, null);
      const price = data.quote?.price;
      return {
        ...stock,
        price: price !== undefined && Number.isFinite(price) && price > 0 ? price : null,
        currency: data.currency,
        priceAsOf: data.quote?.asOf ?? null,
        metrics: calculateMetrics(data.history, asOf),
        anomalies: calculateAnomalies(data.history, asOf),
        failed: false,
        sparkline: sparklineHistory(data.history),
        freshness: data.freshness,
      };
    } catch {
      return { ...stock, price: null, currency: "USD", priceAsOf: null,
        metrics: calculateMetrics([], null), anomalies: calculateAnomalies([], null), failed: true };
    }
  }));
  const coverage = {
    total: rows.length,
    evaluated: rows.filter((row) => !row.failed && row.anomalies.evaluatedRules > 0).length,
    complete: rows.filter((row) => !row.failed && row.anomalies.evaluatedRules === row.anomalies.rules.length).length,
    unavailable: rows.filter((row) => !row.failed && row.anomalies.evaluatedRules === 0).length,
    failed: rows.filter((row) => row.failed).length,
  };
  return { rows, coverage,
    ...(options.brief ? { brief: compareSessions(rows, histories) } : {}),
    flagged: rows.filter((row) => !row.failed && row.anomalies.status === "flagged"),
    status: coverage.total > 0 && coverage.failed === coverage.total ? "error"
      : coverage.complete < coverage.total ? "partial" : "ready" };
}

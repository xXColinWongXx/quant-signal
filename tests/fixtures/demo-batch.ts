import { listStocks } from "./demo-catalog.ts";
import { getStockPrices } from "./demo-prices.ts";
import { sessionCatalog } from "../../src/lib/market-data/sessions.ts";
// Depth and `through` are ignored: the activity query truncates every history itself.
export async function loadSupportedPrices() {
  const universe = listStocks();
  const results = await Promise.allSettled(universe.map(stock => getStockPrices(stock.symbol)));
  return { universe, prices: new Map(universe.map((stock, index) => [stock.symbol, results[index]])) };
}
export const activityHistoryDepth = 81;
/** Coverage over the fixture securities that have synthetic history (AAPL, MSFT). */
export async function loadSessionCatalog() {
  const histories = await Promise.all(listStocks().map(stock => getStockPrices(stock.symbol)));
  const withData = histories.filter(prices => prices.history.length);
  const counts = new Map<string, number>();
  for (const prices of withData) for (const point of prices.history) if (point.close != null && point.close > 0) counts.set(point.date, (counts.get(point.date) ?? 0) + 1);
  return sessionCatalog([...counts].map(([date, covered]) => ({ date, covered })), withData.length, activityHistoryDepth + 1);
}

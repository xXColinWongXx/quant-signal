import { listStocks } from "./demo-catalog.ts";
import { getStockPrices } from "./demo-prices.ts";
export async function loadSupportedPrices() {
  const universe = listStocks();
  const results = await Promise.allSettled(universe.map(stock => getStockPrices(stock.symbol)));
  return { universe, prices: new Map(universe.map((stock, index) => [stock.symbol, results[index]])) };
}

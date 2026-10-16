import type { StockPrices } from "./prices.ts";
import { readPrices } from "./read.ts";
import { isSupportedSymbol } from "../stocks/universe.ts";

export async function getStockPrices(symbol: string): Promise<StockPrices> {
  const canonical = symbol.toUpperCase();
  if (!isSupportedSymbol(canonical)) throw new Error("Unsupported security.");
  const { getMarketRepository } = await import("./server.ts");
  return readPrices(getMarketRepository(), canonical);
}

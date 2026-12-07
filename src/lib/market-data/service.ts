import type { StockPrices } from "./prices.ts";
import { readPrices } from "./read.ts";
import { readPriceBatch } from "./batch.ts";
import { isSupportedSymbol } from "../stocks/universe.ts";

export async function getStockPrices(symbol: string): Promise<StockPrices> {
  const canonical = symbol.toUpperCase();
  if (!isSupportedSymbol(canonical)) throw new Error("Unsupported security.");
  const { getMarketRepository } = await import("./server.ts");
  return readPrices(getMarketRepository(), canonical);
}

/** Load several securities with three database reads rather than three per symbol. */
export async function getStockPricesBatch(symbols: readonly string[], historyLimit?: number) {
  const canonical = [...new Set(symbols.map((symbol) => symbol.toUpperCase()))];
  if (canonical.some((symbol) => !isSupportedSymbol(symbol))) throw new Error("Unsupported security.");
  const { getMarketRepository } = await import("./server.ts");
  const repository = getMarketRepository();
  const references = repository.references(canonical);
  return readPriceBatch(repository, canonical, references, new Date(), historyLimit);
}

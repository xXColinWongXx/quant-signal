import { isSupportedSymbol, supportedSymbols } from "./universe.ts";
export type Stock = { symbol: string; name: string };

/** Reference metadata is read from storage; missing reference data is not invented. */
export async function findStock(symbol: string): Promise<Stock | undefined> {
  const canonical = symbol.toUpperCase();
  if (!isSupportedSymbol(canonical)) return undefined;
  const { getMarketRepository } = await import("../market-data/server.ts");
  const reference = await getMarketRepository().reference(canonical);
  return reference ? { symbol: canonical, name: reference.name } : undefined;
}
export async function supportedReferences() {
  const { getMarketRepository } = await import("../market-data/server.ts");
  return getMarketRepository().references(supportedSymbols);
}
export async function listStocks(): Promise<Stock[]> {
  const references = await supportedReferences();
  const stocks = supportedSymbols.map(symbol => { const ref = references.get(symbol); return ref ? { symbol, name: ref.name } : undefined; });
  // Preserve supported-universe coverage when reference ingestion is incomplete.
  return supportedSymbols.map((symbol, index) => stocks[index] ?? { symbol, name: "Reference metadata unavailable" });
}
export async function searchStocks(query: string): Promise<Stock[]> {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const stocks = [...(await supportedReferences()).values()];
  return stocks.filter((stock) => `${stock.symbol} ${stock.name}`.toLowerCase().includes(normalized))
    .sort((a, b) => {
      const rank = (stock: Stock) => stock.symbol.toLowerCase() === normalized ? 0 : stock.symbol.toLowerCase().startsWith(normalized) ? 1 : 2;
      return rank(a) - rank(b) || a.symbol.localeCompare(b.symbol);
    }).slice(0, 8).map(({ symbol, name }) => ({ symbol, name }));
}

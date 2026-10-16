/** Supported US listings. Expand here; reference names and market data come from storage. */
export const supportedSymbols = Object.freeze([
  "AAPL", "AMZN", "AMD", "BRK.B", "GOOGL", "JPM", "META", "MSFT", "NFLX", "NVDA", "TSLA", "V",
] as const);
export function isSupportedSymbol(symbol: string): boolean {
  return (supportedSymbols as readonly string[]).includes(symbol.toUpperCase());
}

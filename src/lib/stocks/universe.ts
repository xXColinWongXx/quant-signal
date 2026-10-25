/** Curated V1 US common-stock candidates. Reference identity is validated by the provider. */
export const universeBySector = Object.freeze({
  "Information Technology": Object.freeze(["AAPL", "MSFT", "NVDA", "AMD", "AVGO", "ORCL", "CRM", "ADBE"]),
  "Communication Services": Object.freeze(["GOOGL", "META", "NFLX", "DIS"]),
  "Consumer Discretionary": Object.freeze(["AMZN", "TSLA", "HD", "MCD", "NKE", "LOW"]),
  "Consumer Staples": Object.freeze(["WMT", "COST", "PG", "KO", "PEP"]),
  "Health Care": Object.freeze(["JNJ", "UNH", "LLY", "ABBV", "MRK", "PFE"]),
  "Financials": Object.freeze(["BRK.B", "JPM", "V", "BAC", "GS", "MS"]),
  "Industrials": Object.freeze(["CAT", "GE", "HON", "UNP", "UPS"]),
  "Energy": Object.freeze(["XOM", "CVX", "COP"]),
  "Materials": Object.freeze(["SHW", "FCX"]),
  "Utilities": Object.freeze(["NEE", "SO", "DUK"]),
  "Real Estate": Object.freeze(["CBRE", "CSGP"]),
});
export const supportedSymbols: readonly string[] = Object.freeze(Object.values(universeBySector).flat());
export function isSupportedSymbol(symbol: string): boolean {
  return supportedSymbols.includes(symbol.toUpperCase());
}

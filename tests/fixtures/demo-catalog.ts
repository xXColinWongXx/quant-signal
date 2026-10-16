export type Stock = { symbol: string; name: string };

// Temporary sample catalog, not a complete or live market-data source.
const stocks: Stock[] = [
  { symbol: "AAPL", name: "Apple Inc." },
  { symbol: "AMZN", name: "Amazon.com, Inc." },
  { symbol: "AMD", name: "Advanced Micro Devices, Inc." },
  { symbol: "BRK.B", name: "Berkshire Hathaway Inc." },
  { symbol: "GOOGL", name: "Alphabet Inc." },
  { symbol: "JPM", name: "JPMorgan Chase & Co." },
  { symbol: "META", name: "Meta Platforms, Inc." },
  { symbol: "MSFT", name: "Microsoft Corporation" },
  { symbol: "NFLX", name: "Netflix, Inc." },
  { symbol: "NVDA", name: "NVIDIA Corporation" },
  { symbol: "TSLA", name: "Tesla, Inc." },
  { symbol: "V", name: "Visa Inc." },
];

export function searchStocks(query: string): Stock[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  return stocks
    .filter((stock) => `${stock.symbol} ${stock.name}`.toLowerCase().includes(normalized))
    .sort((a, b) => {
      const rank = (stock: Stock) => stock.symbol.toLowerCase() === normalized ? 0 : stock.symbol.toLowerCase().startsWith(normalized) ? 1 : 2;
      return rank(a) - rank(b) || a.symbol.localeCompare(b.symbol);
    })
    .slice(0, 8);
}

export function findStock(symbol: string): Stock | undefined {
  return stocks.find((stock) => stock.symbol === symbol.toUpperCase());
}

/** Full current discovery universe; separate from search's eight-result limit. */
export function listStocks(): Stock[] {
  return stocks.map((stock) => ({ ...stock }));
}

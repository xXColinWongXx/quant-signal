import type { WatchlistRow } from "./rows.ts";

export type SortKey = "symbol" | "price" | "return1d" | "return20d" | "relativeVolume" | "volatility20d";
export type SortDirection = "asc" | "desc";

export function sortWatchlistRows(rows: readonly WatchlistRow[], key: SortKey, direction: SortDirection): WatchlistRow[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const tie = a.symbol.localeCompare(b.symbol);
    if (key === "symbol") return sign * tie;
    const left = key === "price" ? a.price : a.metrics[key].value;
    const right = key === "price" ? b.price : b.metrics[key].value;
    if (left === null && right === null) return tie;
    if (left === null) return 1;
    if (right === null) return -1;
    return sign * (left - right) || tie;
  });
}

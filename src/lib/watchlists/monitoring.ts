import type { WatchlistRow } from "./rows.ts";
import type { SortDirection, SortKey } from "./sorting.ts";

export const monitoringLabels = { all: "All securities", new: "New activity", persistent: "Persistent activity", cleared: "Cleared activity", normal: "No conditions triggered", unavailable: "Comparison unavailable", attention: "Data attention" } as const;
export type MonitoringCategory = keyof typeof monitoringLabels;
export type MonitoringState = { list: string; category: MonitoringCategory; sort: SortKey; direction: SortDirection };
const keys: SortKey[] = ["symbol", "price", "return1d", "return20d", "relativeVolume", "volatility20d"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function monitoringState(query: URLSearchParams): MonitoringState {
  const list = query.get("list") ?? "all", category = query.get("activity") ?? "all", sort = query.get("sort") ?? "symbol";
  return { list: uuid.test(list) ? list : "all", category: Object.hasOwn(monitoringLabels, category) ? category as MonitoringCategory : "all", sort: keys.includes(sort as SortKey) ? sort as SortKey : "symbol", direction: query.get("direction") === "desc" ? "desc" : "asc" };
}
export function monitoringQuery(state: MonitoringState): string {
  const query = new URLSearchParams();
  if (state.list !== "all") query.set("list", state.list);
  if (state.category !== "all") query.set("activity", state.category);
  if (state.sort !== "symbol") query.set("sort", state.sort);
  if (state.direction !== "asc") query.set("direction", state.direction);
  return query.toString();
}
export function needsDataAttention(row: WatchlistRow): boolean {
  return row.dataError || row.freshness?.status === "stale" || row.monitoring?.transition === "unavailable" || row.anomalies.evaluatedRules < row.anomalies.rules.length;
}
export function monitoringRows(rows: readonly WatchlistRow[], category: MonitoringCategory): WatchlistRow[] {
  return rows.filter(row => category === "all" || (category === "attention" ? needsDataAttention(row) : row.monitoring?.transition === category));
}
export function watchlistStockHref(symbol: string, state: MonitoringState, date?: string): string {
  const query = new URLSearchParams({ watch: monitoringQuery(state) });
  if (date) query.set("date", date);
  return `/stocks/${encodeURIComponent(symbol)}?${query}`;
}
/** Query state only; never accept a destination or an ownership claim. */
export function watchlistReturnHref(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 300) return null;
  const query = new URLSearchParams(raw);
  if ([...query.keys()].some(key => !["list", "activity", "sort", "direction"].includes(key) || query.getAll(key).length !== 1)) return null;
  const canonical = monitoringQuery(monitoringState(query));
  return `/watchlist${canonical ? `?${canonical}` : ""}#watchlist-results`;
}

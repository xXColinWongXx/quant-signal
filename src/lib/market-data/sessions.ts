import type { PricePoint, StockPrices } from "./prices.ts";

/** One stored date with the number of tracked securities that have a valid close on it. */
export type SessionCoverage = { date: string; covered: number };
/**
 * Sessions are derived from stored observations, never from a calendar: weekends, holidays and
 * missing provider days simply have no rows. A date is a market session only when at least half the
 * tracked universe has a valid stored close, so a stray partial bar is never offered as a session.
 * Selection starts once enough sessions exist for complete engine baselines through that date.
 */
export type SessionCatalog = {
  sessions: string[]; // ascending market sessions
  supported: string[]; // ascending, selectable (full baseline depth available)
  latest: string | null;
  earliest: string | null; // earliest selectable
  universe: number; minimumCoverage: number; requiredHistory: number;
};

export function sessionCatalog(coverage: readonly SessionCoverage[], universe: number, requiredHistory: number): SessionCatalog {
  const minimumCoverage = Math.max(1, Math.ceil(universe / 2));
  const sessions = coverage.filter(row => isSessionDate(row.date) && row.covered >= minimumCoverage).map(row => row.date).sort();
  const supported = sessions.slice(Math.max(0, requiredHistory - 1));
  return { sessions, supported, latest: supported.at(-1) ?? null, earliest: supported[0] ?? null, universe, minimumCoverage, requiredHistory };
}

export function isSessionDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export type SessionNavigation = { date: string; previous: string | null; next: string | null; latest: string; earliest: string; historical: boolean; position: number; total: number };
export type SessionSelection =
  | { status: "latest" }
  | { status: "selected"; navigation: SessionNavigation }
  | { status: "invalid"; raw: string }
  | { status: "unavailable"; date: string; before: string | null; after: string | null; reason: "not_a_session" | "insufficient_history" }
  | { status: "out_of_range"; date: string; earliest: string | null; latest: string | null };

/** Never substitutes another session: anything other than an exact supported session is reported as such. */
export function selectSession(raw: string | string[] | undefined, catalog: SessionCatalog): SessionSelection {
  if (raw === undefined) return { status: "latest" };
  if (Array.isArray(raw) || !isSessionDate(raw)) return { status: "invalid", raw: Array.isArray(raw) ? raw.join(",") : raw };
  const navigation = navigationFor(raw, catalog);
  if (navigation) return { status: "selected", navigation };
  if (!catalog.latest || !catalog.earliest || raw > catalog.latest || raw < (catalog.sessions[0] ?? catalog.earliest)) return { status: "out_of_range", date: raw, earliest: catalog.earliest, latest: catalog.latest };
  const before = catalog.supported.filter(date => date < raw).at(-1) ?? null;
  const after = catalog.supported.find(date => date > raw) ?? null;
  return { status: "unavailable", date: raw, before, after, reason: catalog.sessions.includes(raw) ? "insufficient_history" : "not_a_session" };
}

/** Neighbours come from stored sessions, not from subtracting calendar days. */
export function navigationFor(date: string | null, catalog: SessionCatalog): SessionNavigation | null {
  if (!date || !catalog.latest || !catalog.earliest) return null;
  const index = catalog.supported.indexOf(date);
  if (index < 0) return null;
  return { date, previous: catalog.supported[index - 1] ?? null, next: catalog.supported[index + 1] ?? null,
    latest: catalog.latest, earliest: catalog.earliest, historical: date !== catalog.latest, position: index + 1, total: catalog.supported.length };
}

/**
 * The point-in-time view of stored prices: observations after `date` are removed before any
 * calculation, and the quote is rebuilt from that truncated history. Earlier history is retained.
 */
export function pricesAsOf(prices: StockPrices, date: string): StockPrices {
  const history = prices.history.filter(point => point.date <= date);
  return { ...prices, history, quote: quoteFromHistory(history) };
}

/** Shared with storage reads so latest and historical quotes are built identically. */
export function quoteFromHistory(history: readonly PricePoint[]): StockPrices["quote"] {
  const latest = history.at(-1), previous = history.at(-2);
  return latest?.close != null ? { price: latest.close, previousClose: previous?.close ?? null, asOf: latest.date } : null;
}

/** Market and stock links keep the selected session; the latest view keeps plain URLs. */
export function sessionQuery(date: string | null | undefined): string {
  return date ? `?date=${encodeURIComponent(date)}` : "";
}
export function stockHref(symbol: string, date?: string | null): string {
  return `/stocks/${encodeURIComponent(symbol)}${sessionQuery(date)}`;
}
export function marketHref(date?: string | null): string {
  return `/market${sessionQuery(date)}`;
}

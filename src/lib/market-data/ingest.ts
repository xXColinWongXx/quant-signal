import { randomUUID } from "node:crypto";
import { MarketDataError, type MarketDataProvider } from "./types.ts";
import type { MarketRepository } from "./repository.ts";

export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`); value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
/** Conservative EOD cutoff: yesterday in New York, after a 2-hour publication buffer. */
export function completedThrough(now: Date): string {
  const buffered = new Date(now.getTime() - 2 * 60 * 60_000);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(buffered);
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return shiftDate(`${get("year")}-${get("month")}-${get("day")}`, -1);
}
export async function ingestSymbol(repository: MarketRepository, provider: MarketDataProvider, symbol: string, options: { now?: Date; reconcile?: boolean } = {}) {
  const now = options.now ?? new Date();
  const through = completedThrough(now);
  const state = await repository.state(symbol);
  if (!options.reconcile && state?.checkedThrough && state.checkedThrough >= through && !state.errorCode && state.succeededAt && now.getTime() - state.succeededAt.getTime() < 6 * 60 * 60_000) return { symbol, status: "cached" as const, bars: 0 };
  const token = randomUUID();
  if (!await repository.acquire(symbol, token, now)) return { symbol, status: "busy" as const, bars: 0 };
  try {
    const existing = await repository.history(symbol);
    const full = !!options.reconcile || !existing.length || !state?.reconciledAt || now.getTime() - state.reconciledAt.getTime() >= 30 * 86400_000;
    const reference = full ? await provider.reference(symbol) : await repository.reference(symbol) ?? await provider.reference(symbol);
    // A little over five calendar years; explicit full reconciliation refreshes retained history.
    const backfillStart = shiftDate(through, -5 * 366);
    const start = full ? backfillStart : shiftDate(existing.at(-1)!.date, -14);
    let bars = await provider.history(reference, start, through);
    if (!bars.length) throw new MarketDataError("unavailable");
    let reconciled = full;
    // Split-adjusted historical revisions must never be mixed with the old price basis.
    const old = new Map(existing.map((bar) => [bar.date, bar]));
    if (!full && bars.some((bar) => old.has(bar.date) && old.get(bar.date)!.close !== bar.close)) {
      bars = await provider.history(reference, backfillStart, through);
      if (!bars.length) throw new MarketDataError("unavailable");
      reconciled = true;
    }
    if (reconciled && existing.length) {
      const retainedStart = existing.find((bar) => bar.date >= backfillStart)?.date;
      if (retainedStart && bars[0].date > shiftDate(retainedStart, 7)) throw new MarketDataError("invalid_data");
      // A replacement must reach the latest known session in the requested window.
      // A successful but truncated response must not erase newer stored history.
      const retainedEnd = existing.findLast((bar) => bar.date >= backfillStart && bar.date <= through)?.date;
      if (retainedEnd && bars.at(-1)!.date < retainedEnd) throw new MarketDataError("invalid_data");
    }
    if (!await repository.complete(symbol, token, reference, bars, through, reconciled, options.now ?? new Date())) throw new MarketDataError("unavailable");
    return { symbol, status: "updated" as const, bars: bars.length };
  } catch (error) {
    const code = error instanceof MarketDataError ? error.code : "storage";
    await repository.fail(symbol, token, code, options.now ?? new Date());
    return { symbol, status: "failed" as const, bars: 0, code };
  }
}

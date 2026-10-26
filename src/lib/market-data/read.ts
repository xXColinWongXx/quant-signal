import { completedThrough, shiftDate } from "./ingest.ts";
import type { MarketRepository } from "./repository.ts";
import type { StockPrices } from "./prices.ts";
import type { StockReference, DailyBar } from "./types.ts";
/** Reads storage only: user navigation never triggers a provider download. */
export async function readPrices(repository: MarketRepository, symbol: string, now = new Date()): Promise<StockPrices> {
  const [reference, history, state] = await Promise.all([repository.reference(symbol), repository.history(symbol), repository.state(symbol)]);
  return pricesFromStorage(reference, history, state, now);
}

/** Shared normalization keeps bulk and individual reads identical. */
export function pricesFromStorage(reference: StockReference | null, history: readonly DailyBar[], state: Awaited<ReturnType<MarketRepository["state"]>> | null, now: Date): StockPrices {
  const latest = history.at(-1);
  const previous = history.at(-2);
  const lastSuccess = state?.succeededAt?.toISOString() ?? null;
  const historyOld = !!latest && latest.date < shiftDate(completedThrough(now), -4);
  const stale = historyOld || !!state?.errorCode || !state?.succeededAt || now.getTime() - state.succeededAt.getTime() > 36 * 60 * 60_000;
  return {
    currency: reference?.currency ?? "USD", source: "twelve-data",
    quote: latest?.close != null ? { price: latest.close, previousClose: previous?.close ?? null, asOf: latest.date } : null,
    history: history.map(({ date, open, high, low, close, volume }) => ({ date, open, high, low, close, volume })),
    freshness: { status: !history.length ? "unavailable" : stale ? "stale" : "current", lastSuccess, latestSession: latest?.date ?? null, refreshFailed: !!state?.errorCode },
  };
}

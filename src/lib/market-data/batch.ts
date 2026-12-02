import { defaultAnomalyConfig } from "../anomalies/index.ts";
import { pricesFromStorage, readPrices } from "./read.ts";
import type { MarketRepository } from "./repository.ts";
import type { StockReference, DailyBar } from "./types.ts";
import type { StockPrices } from "./prices.ts";
import { supportedSymbols } from "../stocks/universe.ts";
import { sessionCatalog } from "./sessions.ts";

// Latest snapshots need SMA50, return/volume baselines, rolling volatility warmup,
// and at most 32 calendar-month sparkline observations. This is not chart history.
export const activityHistoryDepth = Math.max(50, 32, 21,
  defaultAnomalyConfig.returnLookback + 2,
  defaultAnomalyConfig.volumeLookback + 1,
  defaultAnomalyConfig.volatilityLookback + 21);

/** Three queries in the healthy path. Only discovery opts into a bounded tail. */
export async function readPriceBatch(repository: MarketRepository, symbols: readonly string[], references: Map<string, StockReference> | Promise<Map<string, StockReference>>, now = new Date(), historyLimit?: number, through?: string) {
  const unique = [...new Set(symbols)];
  const prices = new Map<string, PromiseSettledResult<StockPrices>>();
  try {
    const [referenceMap, bars, states] = await Promise.all([references, historyLimit === undefined ? repository.histories(unique) : repository.recentHistories(unique, historyLimit, through), repository.states(unique)]);
    const histories = new Map<string, DailyBar[]>();
    for (const bar of bars) {
      const history = histories.get(bar.symbol) ?? [];
      history.push(bar); histories.set(bar.symbol, history);
    }
    const refresh = new Map(states.map(state => [state.symbol, state]));
    for (const symbol of unique) {
      try { prices.set(symbol, { status: "fulfilled", value: pricesFromStorage(referenceMap.get(symbol) ?? null, histories.get(symbol) ?? [], refresh.get(symbol) ?? null, now) }); }
      catch { prices.set(symbol, { status: "rejected", reason: new Error("Market data unavailable.") }); }
    }
  } catch {
    // A failed bulk query must not erase healthy per-symbol results. The pool
    // bounds concurrency; this slower path is reserved for storage failures.
    const results = await Promise.allSettled(unique.map(symbol => readPrices(repository, symbol, now)));
    unique.forEach((symbol, index) => prices.set(symbol, results[index]));
  }
  return prices;
}

/** `through` reads each symbol's tail ending at a historical session; the baseline depth is unchanged. */
export async function loadSupportedPrices(historyDepth = activityHistoryDepth, through?: string) {
  const { getMarketRepository } = await import("./server.ts");
  const repository = getMarketRepository();
  const referencesPromise = repository.references(supportedSymbols);
  const prices = await readPriceBatch(repository, supportedSymbols, referencesPromise, new Date(), historyDepth, through);
  const references = await referencesPromise;
  const universe = supportedSymbols.map(symbol => ({ symbol, name: references.get(symbol)?.name ?? "Reference metadata unavailable" }));
  return { universe, prices };
}

/** Selectable sessions from stored observations only (one grouped query, no provider request). */
export async function loadSessionCatalog() {
  const { getMarketRepository } = await import("./server.ts");
  const coverage = await getMarketRepository().sessionCoverage(supportedSymbols);
  // The Brief compares with the preceding session, so selection needs one session beyond the snapshot depth.
  return sessionCatalog(coverage, supportedSymbols.length, activityHistoryDepth + 1);
}

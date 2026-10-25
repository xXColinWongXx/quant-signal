import { pricesFromStorage, readPrices } from "./read.ts";
import type { MarketRepository } from "./repository.ts";
import type { StockReference, DailyBar } from "./types.ts";
import type { StockPrices } from "./prices.ts";
import { supportedSymbols } from "../stocks/universe.ts";

/** Three queries in the healthy path, preserving full normalized histories. */
export async function readPriceBatch(repository: MarketRepository, symbols: readonly string[], references: Map<string, StockReference>, now = new Date()) {
  const unique = [...new Set(symbols)];
  const prices = new Map<string, PromiseSettledResult<StockPrices>>();
  try {
    const [bars, states] = await Promise.all([repository.histories(unique), repository.states(unique)]);
    const histories = new Map<string, DailyBar[]>();
    for (const bar of bars) {
      const history = histories.get(bar.symbol) ?? [];
      history.push(bar); histories.set(bar.symbol, history);
    }
    const refresh = new Map(states.map(state => [state.symbol, state]));
    for (const symbol of unique) {
      try { prices.set(symbol, { status: "fulfilled", value: pricesFromStorage(references.get(symbol) ?? null, histories.get(symbol) ?? [], refresh.get(symbol) ?? null, now) }); }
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

export async function loadSupportedPrices() {
  const { getMarketRepository } = await import("./server.ts");
  const repository = getMarketRepository();
  const references = await repository.references(supportedSymbols);
  const universe = supportedSymbols.map(symbol => ({ symbol, name: references.get(symbol)?.name ?? "Reference metadata unavailable" }));
  return { universe, prices: await readPriceBatch(repository, supportedSymbols, references) };
}

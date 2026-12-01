import { and, inArray, asc, desc, eq, or, isNull, lt, lte, gt, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../../db/schema.ts";
import type { DailyBar, StockReference } from "./types.ts";
const { stocks, dailyPrices, marketRefresh } = schema;
export function marketRepository(db: PostgresJsDatabase<typeof schema>) {
  return {
    async reference(symbol: string): Promise<StockReference | null> {
      const [row] = await db.select().from(stocks).where(eq(stocks.symbol, symbol));
      if (!row?.providerSymbol || !row.exchange || !row.mic || !row.currency || !row.timezone || !row.referenceUpdatedAt) return null;
      return { symbol: row.symbol, name: row.companyName, providerSymbol: row.providerSymbol, exchange: row.exchange, mic: row.mic, currency: row.currency, timezone: row.timezone };
    },
    async references(symbols: readonly string[]): Promise<Map<string, StockReference>> {
      if (!symbols.length) return new Map();
      const rows = await db.select().from(stocks).where(inArray(stocks.symbol, [...symbols]));
      const result = new Map<string, StockReference>();
      for (const row of rows) {
        if (!row.providerSymbol || !row.exchange || !row.mic || !row.currency || !row.timezone || !row.referenceUpdatedAt) continue;
        result.set(row.symbol, { symbol: row.symbol, name: row.companyName, providerSymbol: row.providerSymbol, exchange: row.exchange, mic: row.mic, currency: row.currency, timezone: row.timezone });
      }
      return result;
    },
    async histories(symbols: readonly string[]) {
      if (!symbols.length) return [];
      return db.select().from(dailyPrices).where(inArray(dailyPrices.symbol, [...symbols])).orderBy(asc(dailyPrices.symbol), asc(dailyPrices.date));
    },
    /** Indexed per-symbol tails in one query; retain null observations and chronological order.
     * `through` bounds the tail for a historical session: no later observation is read. */
    async recentHistories(symbols: readonly string[], count: number, through?: string) {
      if (!Number.isSafeInteger(count) || count < 2) throw new RangeError("History count must be an integer of at least two.");
      if (!symbols.length) return [];
      const recent = db.select().from(dailyPrices)
        .where(through === undefined ? eq(dailyPrices.symbol, sql`requested.symbol`) : and(eq(dailyPrices.symbol, sql`requested.symbol`), lte(dailyPrices.date, through)))
        .orderBy(desc(dailyPrices.date)).limit(count).as("recent");
      return db.select({ symbol: recent.symbol, date: recent.date, open: recent.open, high: recent.high, low: recent.low, close: recent.close, volume: recent.volume, source: recent.source, adjustment: recent.adjustment, fetchedAt: recent.fetchedAt }).from(sql`unnest(ARRAY[${sql.join([...new Set(symbols)].map(symbol => sql`${symbol}`), sql`, `)}]::text[]) as requested(symbol)`)
        .innerJoinLateral(recent, sql`true`).orderBy(asc(recent.symbol), asc(recent.date));
    },
    /** Stored dates with the number of requested symbols holding a valid close: one grouped query. */
    async sessionCoverage(symbols: readonly string[]) {
      if (!symbols.length) return [];
      return db.select({ date: dailyPrices.date, covered: sql<number>`count(*) filter (where ${dailyPrices.close} > 0)`.mapWith(Number) })
        .from(dailyPrices).where(inArray(dailyPrices.symbol, [...new Set(symbols)])).groupBy(dailyPrices.date).orderBy(asc(dailyPrices.date));
    },
    async states(symbols: readonly string[]) {
      if (!symbols.length) return [];
      return db.select().from(marketRefresh).where(inArray(marketRefresh.symbol, [...symbols]));
    },
    async history(symbol: string) {
      return db.select().from(dailyPrices).where(eq(dailyPrices.symbol, symbol)).orderBy(asc(dailyPrices.date));
    },
    async state(symbol: string) {
      const [row] = await db.select().from(marketRefresh).where(eq(marketRefresh.symbol, symbol));
      return row ?? null;
    },
    async acquire(symbol: string, token: string, now: Date) {
      const values = { symbol, leaseToken: token, leaseUntil: new Date(now.getTime() + 10 * 60_000), attemptedAt: now };
      const rows = await db.insert(marketRefresh).values(values).onConflictDoUpdate({
        target: marketRefresh.symbol, set: values,
        setWhere: and(or(isNull(marketRefresh.leaseUntil), lt(marketRefresh.leaseUntil, now)), or(isNull(marketRefresh.retryAfter), lt(marketRefresh.retryAfter, now))),
      }).returning({ token: marketRefresh.leaseToken });
      return rows.length === 1;
    },
    async renew(symbol: string, token: string, now: Date) {
      const rows = await db.update(marketRefresh).set({ leaseUntil: new Date(now.getTime() + 10 * 60_000) })
        .where(and(eq(marketRefresh.symbol, symbol), eq(marketRefresh.leaseToken, token), gt(marketRefresh.leaseUntil, now)))
        .returning({ token: marketRefresh.leaseToken });
      return rows.length === 1;
    },
    async release(symbol: string, token: string) {
      await db.update(marketRefresh).set({ leaseToken: null, leaseUntil: null }).where(and(eq(marketRefresh.symbol, symbol), eq(marketRefresh.leaseToken, token)));
    },
    async complete(symbol: string, token: string, reference: StockReference, bars: DailyBar[], through: string, full: boolean, now: Date) {
      return db.transaction(async (tx) => {
        const [lease] = await tx.select().from(marketRefresh).where(and(eq(marketRefresh.symbol, symbol), eq(marketRefresh.leaseToken, token))).for("update");
        if (!lease || !lease.leaseUntil || lease.leaseUntil < now) return false;
        await tx.insert(stocks).values({ symbol, companyName: reference.name, ...referenceColumns(reference), referenceUpdatedAt: now }).onConflictDoUpdate({ target: stocks.symbol, set: { companyName: reference.name, ...referenceColumns(reference), referenceUpdatedAt: now } });
        // Full reconciliation replaces the retained provider window atomically, including corrections/removals.
        if (full && bars.length) await tx.delete(dailyPrices).where(eq(dailyPrices.symbol, symbol));
        for (let offset = 0; offset < bars.length; offset += 250) {
          await tx.insert(dailyPrices).values(bars.slice(offset, offset + 250).map((bar) => ({ ...bar, symbol, source: "twelve-data", adjustment: "splits", fetchedAt: now }))).onConflictDoUpdate({
            target: [dailyPrices.symbol, dailyPrices.date],
            set: { open: sql`excluded.open`, high: sql`excluded.high`, low: sql`excluded.low`, close: sql`excluded.close`, volume: sql`excluded.volume`, source: sql`excluded.source`, adjustment: sql`excluded.adjustment`, fetchedAt: now },
          });
        }
        await tx.update(marketRefresh).set({ leaseToken: null, leaseUntil: null, succeededAt: now, checkedThrough: through, errorCode: null, retryAfter: null, ...(full ? { reconciledAt: now } : {}) }).where(eq(marketRefresh.symbol, symbol));
        return true;
      });
    },
    async fail(symbol: string, token: string, code: string, now: Date) {
      await db.update(marketRefresh).set({ leaseToken: null, leaseUntil: null, errorCode: code, retryAfter: new Date(now.getTime() + 15 * 60_000) }).where(and(eq(marketRefresh.symbol, symbol), eq(marketRefresh.leaseToken, token)));
    },
  };
}
function referenceColumns(reference: StockReference) {
  return { providerSymbol: reference.providerSymbol, exchange: reference.exchange, mic: reference.mic, currency: reference.currency, timezone: reference.timezone };
}
export type MarketRepository = ReturnType<typeof marketRepository>;

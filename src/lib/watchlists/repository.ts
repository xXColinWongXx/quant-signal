import { and, asc, eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../../db/schema.ts";
import type { Stock } from "../stocks/catalog.ts";

const { watchlists, watchlistItems, stocks } = schema;
export type SavedWatchlist = { id: string; name: string; items: Stock[] };

/** Server-side persistence. Callers supply the authenticated user, never a form's user ID. */
export function watchlistRepository(db: PostgresJsDatabase<typeof schema>) {
  const owned = (userId: string, id: string) => and(eq(watchlists.id, id), eq(watchlists.userId, userId));
  return {
    async list(userId: string): Promise<SavedWatchlist[]> {
      const rows = await db.select({ id: watchlists.id, name: watchlists.name, symbol: stocks.symbol, company: stocks.companyName })
        .from(watchlists)
        .leftJoin(watchlistItems, eq(watchlistItems.watchlistId, watchlists.id))
        .leftJoin(stocks, eq(stocks.symbol, watchlistItems.symbol))
        .where(eq(watchlists.userId, userId))
        .orderBy(asc(watchlists.createdAt), asc(watchlists.id), asc(stocks.symbol));
      const lists = new Map<string, SavedWatchlist>();
      for (const row of rows) {
        if (!lists.has(row.id)) lists.set(row.id, { id: row.id, name: row.name, items: [] });
        if (row.symbol && row.company) lists.get(row.id)!.items.push({ symbol: row.symbol, name: row.company });
      }
      return [...lists.values()];
    },
    async create(userId: string, name: string) {
      const [list] = await db.insert(watchlists).values({ userId, name }).returning({ id: watchlists.id });
      return list.id;
    },
    async rename(userId: string, id: string, name: string) {
      return (await db.update(watchlists).set({ name }).where(owned(userId, id)).returning({ id: watchlists.id })).length > 0;
    },
    async delete(userId: string, id: string) {
      return (await db.delete(watchlists).where(owned(userId, id)).returning({ id: watchlists.id })).length > 0;
    },
    async add(userId: string, id: string, stock: Stock) {
      return db.transaction(async (tx) => {
        // Lock the parent so deletion cannot race the ownership check and insertion.
        const [list] = await tx.select({ id: watchlists.id }).from(watchlists).where(owned(userId, id)).for("update");
        if (!list) return "not_found" as const;
        await tx.insert(stocks).values({ symbol: stock.symbol, companyName: stock.name }).onConflictDoNothing();
        const inserted = await tx.insert(watchlistItems).values({ watchlistId: id, symbol: stock.symbol })
          .onConflictDoNothing().returning({ symbol: watchlistItems.symbol });
        return inserted.length ? "added" as const : "duplicate" as const;
      });
    },
    async remove(userId: string, id: string, symbol: string) {
      return db.transaction(async (tx) => {
        const [list] = await tx.select({ id: watchlists.id }).from(watchlists).where(owned(userId, id)).for("update");
        if (!list) return false;
        return (await tx.delete(watchlistItems)
          .where(and(eq(watchlistItems.watchlistId, id), eq(watchlistItems.symbol, symbol)))
          .returning({ symbol: watchlistItems.symbol })).length > 0;
      });
    },
  };
}
export type WatchlistRepository = ReturnType<typeof watchlistRepository>;

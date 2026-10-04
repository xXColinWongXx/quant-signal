import { index, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const stocks = pgTable("stocks", {
  symbol: text("symbol").primaryKey(),
  companyName: text("company_name").notNull(),
  sector: text("sector"),
  industry: text("industry"),
});

export const watchlists = pgTable("watchlists", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("watchlists_user_id_idx").on(table.userId)]);

export const watchlistItems = pgTable("watchlist_items", {
  watchlistId: uuid("watchlist_id").notNull().references(() => watchlists.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull().references(() => stocks.symbol, { onDelete: "restrict", onUpdate: "cascade" }),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  primaryKey({ columns: [table.watchlistId, table.symbol] }),
  index("watchlist_items_symbol_idx").on(table.symbol),
]);

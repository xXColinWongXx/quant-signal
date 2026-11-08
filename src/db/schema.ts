import { bigint, date, doublePrecision, boolean, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const stocks = pgTable("stocks", {
  symbol: text("symbol").primaryKey(),
  companyName: text("company_name").notNull(),
  providerSymbol: text("provider_symbol"),
  exchange: text("exchange"),
  mic: text("mic"),
  currency: text("currency"),
  timezone: text("timezone"),
  referenceUpdatedAt: timestamp("reference_updated_at", { withTimezone: true }),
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

// Better Auth core models. OAuth token fields are nullable; no OAuth provider is enabled.
export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [index("sessions_user_id_idx").on(table.userId)]);

export const accounts = pgTable("accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  password: text("password"),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [
  index("accounts_user_id_idx").on(table.userId),
  uniqueIndex("accounts_provider_account_idx").on(table.providerId, table.accountId),
]);

export const verifications = pgTable("verifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [index("verifications_identifier_idx").on(table.identifier)]);

// Shared Better Auth request limits work across serverless instances.
export const rateLimits = pgTable("rate_limits", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// Normalized observations remain separate from calculated metrics and user data.
export const dailyPrices = pgTable("daily_prices", {
  symbol: text("symbol").notNull().references(() => stocks.symbol, { onDelete: "restrict", onUpdate: "cascade" }),
  date: date("date").notNull(),
  open: doublePrecision("open"), high: doublePrecision("high"), low: doublePrecision("low"),
  close: doublePrecision("close"), volume: doublePrecision("volume"),
  source: text("source").notNull(),
  adjustment: text("adjustment").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
}, (table) => [primaryKey({ columns: [table.symbol, table.date] })]);

export const marketRefresh = pgTable("market_refresh", {
  symbol: text("symbol").primaryKey(),
  leaseToken: uuid("lease_token"),
  leaseUntil: timestamp("lease_until", { withTimezone: true }),
  attemptedAt: timestamp("attempted_at", { withTimezone: true }),
  succeededAt: timestamp("succeeded_at", { withTimezone: true }),
  reconciledAt: timestamp("reconciled_at", { withTimezone: true }),
  checkedThrough: date("checked_through"),
  retryAfter: timestamp("retry_after", { withTimezone: true }),
  errorCode: text("error_code"),
});

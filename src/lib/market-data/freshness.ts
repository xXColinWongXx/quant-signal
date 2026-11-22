import type { StockPrices } from "./prices.ts";
export type Freshness = NonNullable<StockPrices["freshness"]>;
/** Explain evidence, not an assumed provider failure. No credentials or raw error messages. */
export function freshnessMessage(freshness: Freshness): string {
  if (freshness.refreshFailed) return "The latest update failed. Showing the last available session.";
  if (freshness.status === "unavailable") return `Price history is not available yet.${freshness.lastAttempt === null ? " No refresh attempt is recorded." : ""}`;
  if (freshness.lastAttempt === null) return "No refresh attempt is recorded. Stored data has not been verified by a refresh.";
  if (!freshness.lastSuccess) return "No successful refresh is recorded. Stored data has not been verified.";
  if (freshness.status === "stale") return "Stored data needs a freshness check. No recent successful update has verified current coverage; this is not a recorded provider failure.";
  return "Refresh is within the freshness window. The displayed date is the latest stored session, not a live quote.";
}

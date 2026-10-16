import type { StockPrices } from "@/lib/market-data/prices";
export function MarketDataNotice({ freshness }: { freshness?: StockPrices["freshness"] }) {
  return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
    Daily/EOD data · Twelve Data · Split-adjusted prices. Analytics use completed daily observations, not real-time quotes.
    {freshness && <> {freshness.status === "unavailable" ? "History unavailable." : freshness.status === "stale" ? "Refresh overdue or failed; showing stored observations." : "Stored data refreshed recently."}
      {freshness.latestSession && <> Latest stored session: {freshness.latestSession}.</>}
      {freshness.lastSuccess && <> Last successful refresh: {freshness.lastSuccess}.</>}
    </>}
  </p>;
}

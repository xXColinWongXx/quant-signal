import type { StockPrices } from "@/lib/market-data/prices";

const refreshDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
});

export function MarketDataNotice({ freshness }: { freshness?: StockPrices["freshness"] }) {
  const needsAttention = freshness?.status === "stale" || freshness?.status === "unavailable";
  const refreshedAt = freshness?.lastSuccess ? new Date(freshness.lastSuccess) : null;
  const validRefresh = refreshedAt && Number.isFinite(refreshedAt.getTime());
  return <aside aria-label="Market data information" className={`rounded-xl border p-4 text-sm leading-6 ${needsAttention ? "border-amber-200 bg-amber-50 text-amber-950" : "border-slate-200 bg-slate-50 text-slate-600"}`}>
    <p className="font-medium">Daily / end-of-day data · Twelve Data</p>
    <p>Split-adjusted prices from completed daily observations. Not real-time quotes.</p>
    {freshness && <div className="mt-2 border-t border-current/15 pt-2">
      <p className="font-medium">{freshness.status === "unavailable" ? "History unavailable" : freshness.status === "stale" ? "Daily data is out of date" : "Daily data updated recently"}</p>
      {freshness.status === "stale" && <p>{freshness.refreshFailed ? "The latest update failed. Showing the last available session." : "Data is out of date. Showing the last available session."}</p>}
      {freshness.status === "unavailable" && <p>Price history is not available yet.</p>}
      {freshness.latestSession && <p>Latest available session: <time dateTime={freshness.latestSession}>{freshness.latestSession}</time></p>}
      {validRefresh && <p>Last successful refresh: <time dateTime={freshness.lastSuccess!}>{refreshDate.format(refreshedAt)} UTC</time></p>}
    </div>}
  </aside>;
}

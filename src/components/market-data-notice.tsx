import type { StockPrices } from "@/lib/market-data/prices";

const refreshDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
export function MarketDataNotice({ freshness }: { freshness?: StockPrices["freshness"] }) {
  const needsAttention = freshness?.status === "stale" || freshness?.status === "unavailable";
  const refreshedAt = freshness?.lastSuccess ? new Date(freshness.lastSuccess) : null;
  const validRefresh = refreshedAt && Number.isFinite(refreshedAt.getTime());
  return <aside aria-label="Market data information" className={`rounded border px-3 py-2 text-xs leading-5 ${needsAttention ? "border-amber-200 bg-amber-50 text-amber-950" : "border-slate-200 bg-slate-50 text-slate-600"}`}>
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><p>Daily / end-of-day data · Twelve Data{freshness?.latestSession && <> · <time dateTime={freshness.latestSession}>{freshness.latestSession}</time></>}</p>
    {freshness && <p className="font-medium">{freshness.status === "unavailable" ? "History unavailable" : freshness.status === "stale" ? "Refresh needs attention" : "Refresh completed"}</p>}</div>
    {freshness?.status === "stale" && <p>{freshness.refreshFailed ? "The latest update failed. Showing the last available session." : "Refresh is overdue or history is older than the current freshness tolerance. Showing the last available session."}</p>}
    {freshness?.status === "unavailable" && <p>Price history is not available yet.</p>}
    <details><summary className="cursor-pointer">Data source and timing · Not real-time quotes</summary><p>Split-adjusted prices from completed daily observations.</p>
      {freshness?.latestSession && <p>Latest available session: {freshness.latestSession}</p>}
      {validRefresh && <p>Last successful refresh: <time dateTime={freshness!.lastSuccess!}>{refreshDate.format(refreshedAt)} UTC</time></p>}
    </details>
  </aside>;
}

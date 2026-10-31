
import { sessionLabel } from "@/lib/session-label";
import type { StockPrices } from "@/lib/market-data/prices";
const refreshDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
export function MarketDataNotice({ freshness }: { freshness?: StockPrices["freshness"] }) {
  const needsAttention = freshness?.status === "stale" || freshness?.status === "unavailable";
  const refreshedAt = freshness?.lastSuccess ? new Date(freshness.lastSuccess) : null;
  const validRefresh = refreshedAt && Number.isFinite(refreshedAt.getTime());
  return <aside aria-label="Market data information" className={`border-b py-2 text-[11px] leading-5 ${needsAttention ? "border-amber-200 text-amber-950" : "border-slate-200 text-slate-500"}`}>
    <details><summary className="cursor-pointer">Daily / end-of-day data · Twelve Data <span className="ml-2">{freshness?.status === "unavailable" ? "History unavailable" : freshness?.status === "stale" ? "Refresh needs attention" : "Source & timing"}</span></summary>
      <div className="mt-2 space-y-1"><p>Not real-time quotes. Split-adjusted prices from completed daily observations. Session dates and refresh times describe different things; weekends and exchange holidays do not create new daily bars.</p>
        {freshness?.latestSession && <p>Latest stored session: <time dateTime={freshness.latestSession}>{sessionLabel(freshness.latestSession)}</time></p>}
        {validRefresh && <p>Last successful refresh: <time dateTime={freshness!.lastSuccess!}>{refreshDate.format(refreshedAt)} UTC</time></p>}
      </div>
    </details>
    {freshness?.status === "stale" && <p>{freshness.refreshFailed ? "The latest update failed. Showing the last available session." : "The stored data needs a freshness check. Showing the last available session; a later calendar date alone does not mean a trading session is missing."}</p>}
    {freshness?.status === "unavailable" && <p>Price history is not available yet.</p>}
  </aside>;
}

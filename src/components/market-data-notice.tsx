import { freshnessMessage } from "@/lib/market-data/freshness";

import { sessionLabel } from "@/lib/session-label";
import type { StockPrices } from "@/lib/market-data/prices";
const refreshDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
export function MarketDataNotice({ freshness, contextSession }: { freshness?: StockPrices["freshness"]; contextSession?:string|null }) {
  const needsAttention = freshness?.status === "stale" || freshness?.status === "unavailable";
  const refreshedAt = freshness?.lastSuccess ? new Date(freshness.lastSuccess) : null;
  const validRefresh = refreshedAt && Number.isFinite(refreshedAt.getTime());
  return <aside aria-label="Market data information" className={`data-notice border-b py-2 text-[11px] leading-5 ${needsAttention ? "border-amber-200 text-amber-950" : "border-slate-200 text-slate-500"}`}>
    {freshness?.latestSession && freshness.latestSession !== contextSession && <p className="text-sm">Latest stored session · <time dateTime={freshness.latestSession}>{sessionLabel(freshness.latestSession)}</time></p>}
    <details><summary className="cursor-pointer">Daily / end-of-day data · Twelve Data <span className="ml-2">{freshness?.status === "unavailable" ? "History unavailable" : freshness?.status === "stale" ? "Refresh needs attention" : "Source & timing"}</span></summary>
      <div className="mt-2 space-y-1"><p>Not real-time quotes. Split-adjusted prices from completed daily observations. Session dates and refresh times describe different things; weekends and exchange holidays do not create new daily bars. A later calendar date alone does not mean a trading session is missing.</p>
        {freshness?.checkedThrough && <p>Last requested coverage through {sessionLabel(freshness.checkedThrough)}. This does not guarantee the provider returned that session.</p>}
        {validRefresh && <p>Last successful refresh: <time dateTime={freshness!.lastSuccess!}>{refreshDate.format(refreshedAt)} UTC</time></p>}
      </div>
    </details>
    {freshness && needsAttention && <p>{freshnessMessage(freshness)}{freshness.status === "unavailable" && freshness.refreshFailed ? " Price history is not available yet." : ""}</p>}

  </aside>;
}

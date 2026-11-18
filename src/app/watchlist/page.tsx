import { ReadingGuide } from "@/components/education/reading-guide";
import { MetricGuide } from "@/components/market/metric-guide";
import { MarketDataNotice } from "@/components/market-data-notice";
import type { Metadata } from "next";
import Link from "next/link";
import { loadWatchlists } from "./actions";
import { watchlistRows } from "@/lib/watchlists/rows";
import { CreateWatchlist, WatchlistCard } from "@/components/watchlists/management";
import { WatchlistStockTable } from "@/components/watchlists/stock-table";

export const metadata: Metadata = { title: "Watchlists" };
export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  const result = await loadWatchlists();
  if (!result.ok) {
    if (!result.unauthenticated) throw new Error("Watchlists could not be loaded.");
    return <section className="watchlist-intro grid gap-8 py-8 md:grid-cols-[1.2fr_1fr] md:gap-12 md:py-16">
      <div>
        <p className="eyebrow">Track / Your monitoring workspace</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Watchlists</h1>
        <p className="mt-4 max-w-lg leading-relaxed text-slate-600">Build a watchlist around your research. Compare performance, volume and unusual activity in one place, then open a security to understand the evidence.</p>
        <div className="mt-6 flex flex-wrap items-center gap-5 text-sm font-medium"><Link href="/sign-in" className="rounded bg-teal-800 px-5 py-3 text-white">Sign in</Link><Link href="/sign-up" className="text-teal-800 underline underline-offset-4">Create an account</Link></div>
        <ReadingGuide page="watchlist" />
        <Link href="/market" className="mt-6 inline-block text-sm text-slate-600 underline underline-offset-4">Explore the Market first</Link>
      </div>
      <ol className="divide-y divide-slate-200 border-y border-slate-200">
        {[['01', 'Organize your research', 'Create named lists and add securities from their analysis pages.'], ['02', 'Monitor the evidence', 'Compare returns, relative volume and volatility alongside existing activity flags.'], ['03', 'Follow the context', 'Open a stock’s history and see why its current activity stands out.']].map(([step, title, description]) => <li key={step} className="flex gap-4 py-6"><span className="numeric text-sm text-teal-800">{step}</span><div><h2 className="font-semibold">{title}</h2><p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p></div></li>)}
      </ol>
    </section>;
  }
  const rows = await watchlistRows(result.lists.flatMap((list) => list.items));
  const bySymbol = new Map(rows.map((row) => [row.symbol, row]));
  return <div className="min-w-0 space-y-5">
    <div className="work-title"><div><p className="eyebrow">Track / Monitoring workspace</p><h1 className="text-2xl font-semibold tracking-tight">Watchlists</h1>
      <p className="mt-2 text-slate-600">Your securities. Their activity. One monitoring workspace.</p></div></div>

    <ReadingGuide page="watchlist" />
    <section aria-label="Watchlist monitoring summary" className="flex flex-wrap gap-x-8 gap-y-3 border-y border-slate-200 py-3 text-sm">
      <p><strong className="numeric">{result.lists.length}</strong> {result.lists.length === 1 ? "watchlist" : "watchlists"}</p><p><strong className="numeric">{rows.length}</strong> unique {rows.length === 1 ? "security" : "securities"}</p><p><strong className="numeric">{rows.filter(row => row.anomalies.status === "flagged").length}</strong> with unusual activity</p><p><strong className="numeric">{rows.filter(row => row.dataError || row.freshness?.status === "stale").length}</strong> needing data attention</p>
    </section>
    <div className="monitor-toolbar">
    <nav aria-label="Watchlist sections" className="flex flex-wrap gap-2">{result.lists.map(list => <a key={list.id} href={`#watchlist-${list.id}`} className="rounded border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-teal-800">{list.name}</a>)}</nav>
    <details open={!result.lists.length} className="monitor-create"><summary className="cursor-pointer font-medium text-teal-800">Create a watchlist</summary><div className="mt-3"><CreateWatchlist /></div></details>
    </div>
    {!result.lists.length && <p className="text-sm text-slate-600">Name your first watchlist above, then add stocks from their analysis pages.</p>}
    {result.lists.map((list) => <WatchlistCard key={list.id} id={list.id} name={list.name} count={list.items.length}>
      <WatchlistStockTable id={list.id} name={list.name} rows={list.items.map((item) => bySymbol.get(item.symbol)!)} />
    </WatchlistCard>)}
    <MetricGuide />
    <MarketDataNotice />
  </div>;
}

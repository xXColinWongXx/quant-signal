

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
    return <section className="watchlist-intro">
      <h1>Keep your research in view</h1><p className="mt-4">Watchlists bring the stocks you follow into one monitoring view: latest closes, recent returns, trading activity and the same anomaly evidence used on Market.</p>
      <div className="mt-6 flex flex-wrap items-center gap-5"><Link href="/sign-in" className="primary-action">Sign in to your watchlists</Link><Link href="/sign-up" className="text-teal-800 underline">Create an account</Link></div>
      <p className="mt-8 text-sm">Start with a stock that interests you. Use “Add to watchlist” on its analysis page to track it here. A watchlist records securities to monitor, not holdings or trades.</p><Link href="/market" className="mt-5 inline-block text-teal-800">Find a stock on Market →</Link>
    </section>;
  }
  const rows = await watchlistRows(result.lists.flatMap((list) => list.items));
  const bySymbol = new Map(rows.map((row) => [row.symbol, row]));
  return <div className="min-w-0 space-y-5">
    <div className="work-title"><div><h1 className="text-2xl font-semibold tracking-tight">Watchlists</h1>
      <p className="mt-2 text-slate-600">Your securities. Their activity. One monitoring workspace.</p></div></div>


    <section aria-label="Watchlist monitoring summary" className="monitor-summary">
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
    <nav className="reference-links"><Link href="/learn#reading">Reading monitored activity</Link><Link href="/learn/glossary">Metric definitions</Link></nav>
    <MarketDataNotice />
  </div>;
}

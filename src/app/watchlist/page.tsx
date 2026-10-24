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
    return <section className="panel p-5">
      <h1 className="text-2xl font-semibold tracking-tight">Your watchlists</h1>
      <p className="mt-3 text-slate-600">Sign in to save securities and monitor their quantitative metrics.</p>
      <div className="mt-5 flex gap-5 text-sm font-medium text-teal-800"><Link href="/sign-in" className="underline">Sign in</Link><Link href="/sign-up" className="underline">Create an account</Link></div>
    </section>;
  }
  const rows = await watchlistRows(result.lists.flatMap((list) => list.items));
  const bySymbol = new Map(rows.map((row) => [row.symbol, row]));
  return <div className="min-w-0 space-y-5">
    <div><h1 className="text-2xl font-semibold tracking-tight">Your watchlists</h1>
      <p className="mt-2 text-slate-600">Track saved securities using the same metrics as their stock pages.</p></div>
    <details open={!result.lists.length} className="panel p-4"><summary className="cursor-pointer font-medium text-teal-800">Create a watchlist</summary><div className="mt-3"><CreateWatchlist /></div></details>
    <section aria-label="Watchlist monitoring summary" className="flex flex-wrap gap-x-8 gap-y-3 border-y border-slate-200 py-3 text-sm">
      <p><strong className="numeric">{result.lists.length}</strong> watchlists</p><p><strong className="numeric">{rows.length}</strong> unique securities</p><p><strong className="numeric">{rows.filter(row => row.anomalies.status === "flagged").length}</strong> with unusual activity</p><p><strong className="numeric">{rows.filter(row => row.dataError || row.freshness?.status === "stale").length}</strong> needing data attention</p>
    </section>
    <nav aria-label="Watchlist sections" className="flex flex-wrap gap-2">{result.lists.map(list => <a key={list.id} href={`#watchlist-${list.id}`} className="rounded border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-teal-800">{list.name}</a>)}</nav>
    <MarketDataNotice />
    {!result.lists.length && <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-slate-600">You haven’t created a watchlist yet. Give your first list a name above, then search for a stock to add.</p>}
    {result.lists.map((list) => <WatchlistCard key={list.id} id={list.id} name={list.name} count={list.items.length}>
      <WatchlistStockTable id={list.id} name={list.name} rows={list.items.map((item) => bySymbol.get(item.symbol)!)} />
    </WatchlistCard>)}
  </div>;
}

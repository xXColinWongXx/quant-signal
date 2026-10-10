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
    return <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Your watchlists</h1>
      <p className="mt-3 text-slate-600">Sign in to save securities and monitor their quantitative metrics.</p>
      <div className="mt-5 flex gap-5 text-sm font-medium text-teal-800"><Link href="/sign-in" className="underline">Sign in</Link><Link href="/sign-up" className="underline">Create an account</Link></div>
    </section>;
  }
  const rows = await watchlistRows(result.lists.flatMap((list) => list.items));
  const bySymbol = new Map(rows.map((row) => [row.symbol, row]));
  return <div className="min-w-0 space-y-8">
    <div><h1 className="text-3xl font-semibold tracking-tight">Your watchlists</h1>
      <p className="mt-2 text-slate-600">Track saved securities using the same metrics as their stock pages.</p></div>
    <section aria-label="Create a watchlist" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><CreateWatchlist /></section>
    <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Demo market data · Your watchlists are saved to your account, but prices and metrics are synthetic examples. Only AAPL and MSFT have sample history; no symbol has volume data. These are not live market readings.</p>
    {!result.lists.length && <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-slate-600">You haven’t created a watchlist yet. Give your first list a name above, then search for a stock to add.</p>}
    {result.lists.map((list) => <WatchlistCard key={list.id} id={list.id} name={list.name} count={list.items.length}>
      <WatchlistStockTable id={list.id} name={list.name} rows={list.items.map((item) => bySymbol.get(item.symbol)!)} />
    </WatchlistCard>)}
  </div>;
}

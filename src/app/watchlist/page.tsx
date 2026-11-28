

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
    return <div className="watchlist-page archive-page">
      <section className="watchlist-intro-stage" aria-labelledby="watchlist-intro-heading">
        <header className="archive-dateline"><span>Watchlists / Your research list</span><span>Signed out · Daily / EOD</span></header>
        <h1 id="watchlist-intro-heading">Keep your research in view.</h1>
        <div className="watchlist-intro-body">
          <p>Watchlists bring the stocks you follow into one monitoring view: latest closes, recent returns, trading activity and the same anomaly evidence used on Market.</p>
          <div className="watchlist-intro-actions"><Link href="/sign-in" className="stage-action">Sign in to your watchlists <span aria-hidden="true">+</span></Link><Link href="/sign-up" className="stage-link">Create an account</Link></div>
        </div>
        <aside className="watchlist-intro-note"><p>Start with a stock that interests you. Use “Add to watchlist” on its analysis page to track it here. A watchlist records securities to monitor, not holdings or trades.</p><Link href="/market" className="stage-link">Find a stock on Market →</Link></aside>
      </section>
    </div>;
  }
  const rows = await watchlistRows(result.lists.flatMap((list) => list.items));
  const bySymbol = new Map(rows.map((row) => [row.symbol, row]));
  const flagged = rows.filter(row => row.anomalies.status === "flagged").length;
  const attention = rows.filter(row => row.dataError || row.freshness?.status === "stale").length;
  return <div className="watchlist-page archive-page min-w-0">
    <section className="watchlist-opening" aria-labelledby="watchlist-heading">
      <header className="archive-dateline"><span>Watchlists / Your research list</span><span>Daily / EOD · Same evidence as Market</span></header>
      <div className="archive-reading">
        <div><h1 id="watchlist-heading">Watchlists</h1><p>Your securities. Their activity. One monitoring workspace.</p></div>
        <section aria-label="Watchlist monitoring summary" className="monitor-summary">
          <p><strong className="numeric">{result.lists.length}</strong> {result.lists.length === 1 ? "watchlist" : "watchlists"}</p><p><strong className="numeric">{rows.length}</strong> unique {rows.length === 1 ? "security" : "securities"}</p><p><strong className="numeric">{flagged}</strong> with unusual activity</p><p><strong className="numeric">{attention}</strong> needing data attention</p>
        </section>
      </div>
      {rows.length > 0 && <figure className="watchlist-roster">
        <div className="roster-marks" role="img" aria-label={`${rows.length} saved securities: ${flagged} with unusual activity in their latest stored session, ${attention} needing data attention.`}>{[...rows].sort((a, b) => Number(b.anomalies.status === "flagged") - Number(a.anomalies.status === "flagged") || a.symbol.localeCompare(b.symbol)).map(row => <Link key={row.symbol} href={`/stocks/${encodeURIComponent(row.symbol)}`} className="roster-mark" data-flagged={row.anomalies.status === "flagged"} data-attention={!!row.dataError || row.freshness?.status === "stale"}><span>{row.symbol}</span></Link>)}</div>
        <figcaption>Each mark is one saved security. Bright marks are flagged by the anomaly engine; dashed marks need data attention.</figcaption>
      </figure>}
      <div className="monitor-toolbar">
        <nav aria-label="Watchlist sections">{result.lists.map(list => <a key={list.id} href={`#watchlist-${list.id}`}>{list.name}<span>{list.items.length}</span></a>)}</nav>
        <details open={!result.lists.length} className="monitor-create"><summary>Create a watchlist <span aria-hidden="true">+</span></summary><div className="monitor-create-form"><CreateWatchlist /></div></details>
      </div>
    </section>
    <div className="watchlist-sheet">
    {!result.lists.length && <p className="watchlist-empty">Name your first watchlist above, then add stocks from their analysis pages.</p>}
    {result.lists.map((list) => <WatchlistCard key={list.id} id={list.id} name={list.name} count={list.items.length}>
      <WatchlistStockTable id={list.id} name={list.name} rows={list.items.map((item) => bySymbol.get(item.symbol)!)} />
    </WatchlistCard>)}
    <footer className="watchlist-reference"><nav className="reference-links"><Link href="/learn#reading">Reading monitored activity</Link><Link href="/learn/glossary">Metric definitions</Link></nav>
    <MarketDataNotice /></footer>
    </div>
  </div>;
}

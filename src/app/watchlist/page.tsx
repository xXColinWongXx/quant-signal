

import { loadSessionCatalog } from "@/lib/market-data/batch";
import { WatchlistWorkspace } from "@/components/watchlists/workspace";
import type { Metadata } from "next";
import Link from "next/link";
import { loadWatchlists } from "./actions";
import { watchlistRows } from "@/lib/watchlists/rows";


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
          <div className="watchlist-intro-actions"><Link href="/sign-in?returnTo=%2Fwatchlist" className="stage-action">Sign in to your watchlists <span aria-hidden="true">+</span></Link><Link href="/sign-up?returnTo=%2Fwatchlist" className="stage-link">Create an account</Link></div>
        </div>
        <aside className="watchlist-intro-note"><p>Start with a stock that interests you. Use “Add to watchlist” on its analysis page to track it here. A watchlist records securities to monitor, not holdings or trades.</p><Link href="/market" className="stage-link">Find a stock on Market →</Link></aside>
      </section>
    </div>;
  }
  const items = result.lists.flatMap(list => list.items);
  const catalog = items.length ? await loadSessionCatalog().catch(() => null) : null;
  // A catalog failure disables comparisons, not the owner's lists or latest stored metrics.
  const sessions = catalog?.sessions ?? [];
  const rows = await watchlistRows(items, undefined, undefined, sessions);
  return <div className="watchlist-page archive-page min-w-0"><WatchlistWorkspace lists={result.lists} rows={rows} session={sessions.at(-1) ?? null} previousSession={sessions.at(-2) ?? null}/></div>;
}

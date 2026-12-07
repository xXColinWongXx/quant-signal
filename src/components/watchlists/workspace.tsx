"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { SavedWatchlist } from "@/lib/watchlists/repository";
import type { WatchlistRow } from "@/lib/watchlists/rows";
import { monitoringLabels, monitoringQuery, monitoringRows, monitoringState, needsDataAttention, watchlistStockHref, type MonitoringState, type MonitoringCategory } from "@/lib/watchlists/monitoring";
import { sessionLabel } from "@/lib/session-label";
import { CreateWatchlist, WatchlistCard } from "./management";
import { WatchlistStockTable } from "./stock-table";

export function WatchlistWorkspace({ lists, rows, session, previousSession }: { lists: SavedWatchlist[]; rows: WatchlistRow[]; session: string | null; previousSession: string | null }) {
  const search = useSearchParams();
  const state = monitoringState(new URLSearchParams(search?.toString()));
  const selected = lists.find(list => list.id === state.list);
  const missingList = state.list !== "all" && !selected;
  const scope = state.list === "all" ? rows : selected ? rows.filter(row => selected.items.some(item => item.symbol === row.symbol)) : [];
  const visible = monitoringRows(scope, state.category);
  function update(next: Partial<MonitoringState>) {
    const query = monitoringQuery({ ...monitoringState(new URLSearchParams(window.location.search)), ...next });
    // Native history keeps local selection instant and integrates with Next back/forward.
    window.history.pushState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }
  return <>
    <section className="watchlist-opening" aria-labelledby="watchlist-heading">
      <header className="archive-dateline"><span>Watchlists / Your research list</span><span>Daily / EOD · Same evidence as Market</span></header>
      <div className="archive-reading"><div><h1 id="watchlist-heading">Watchlists</h1><p>Your securities. What changed. Where to look next.</p></div><section aria-label="Watchlist monitoring summary" className="monitor-summary"><p><strong className="numeric">{lists.length}</strong> watchlists</p><p><strong className="numeric">{scope.length}</strong> unique securities in view</p><p><strong className="numeric">{scope.filter(needsDataAttention).length}</strong> needing data attention</p></section></div>
      <div className="watch-session-brief"><p><strong>{session ? sessionLabel(session) : "Comparison session unavailable"}</strong>{previousSession && <> compared with {sessionLabel(previousSession)}</>}</p><p>Latest eligible stored market sessions · current saved membership, not a historical portfolio.</p>
        <nav aria-label="Monitoring activity">{(Object.keys(monitoringLabels) as MonitoringCategory[]).map(category => <button key={category} aria-pressed={state.category === category} onClick={() => update({category})}><strong>{monitoringRows(scope, category).length}</strong><span>{monitoringLabels[category]}</span></button>)}</nav>
        <details><summary>How session monitoring works</summary><p>New: no configured condition previously triggered, at least one now. Persistent: activity in both sessions. Cleared: prior activity, no configured condition now. No conditions triggered: neither session. These are security-level transitions; reasons may change independently.</p><p>Both sessions must have complete anomaly assessments. Missing observations and incomplete rules remain unavailable, never cleared or normal. Data attention overlaps these categories and also includes stale refreshes and load failures. Stored sessions follow the shared market catalog, not calendar-day subtraction.</p></details>
      </div>
      {scope.length > 0 && <figure className="watchlist-roster"><div className="roster-marks" role="img" aria-label="Saved securities; bright marks currently flagged, dashed marks need data attention">{scope.map(row => <Link prefetch={false} key={row.symbol} href={watchlistStockHref(row.symbol, state)} className="roster-mark" data-flagged={row.anomalies.status === "flagged"} data-attention={needsDataAttention(row)}><span>{row.symbol}</span></Link>)}</div><figcaption>One mark per security in this list selection. Bright: latest stored activity flagged. Dashed: data attention. Activity buttons filter the table below.</figcaption></figure>}
      <div className="monitor-toolbar"><label className="watch-list-selector">Research list<select className="archive-input" value={state.list} onChange={event => update({list:event.target.value})}><option value="all">All watchlists · {rows.length} unique securities</option>{missingList && <option value={state.list}>Unavailable watchlist</option>}{lists.map(list => <option key={list.id} value={list.id}>{list.name} · {list.items.length}</option>)}</select></label><details open={!lists.length} className="monitor-create"><summary>Create a watchlist +</summary><div className="monitor-create-form"><CreateWatchlist /></div></details></div>
    </section>
    <div className="watchlist-sheet"><section aria-labelledby="watchlist-results"><div className="watch-results-heading"><div><h2 id="watchlist-results">{selected?.name ?? (missingList ? "Watchlist unavailable" : "All watched securities")}</h2><p role="status">{monitoringLabels[state.category]} · {visible.length} of {scope.length} securities</p></div><button className="stage-link" onClick={() => update({category:"all",sort:"symbol",direction:"asc"})}>Reset monitoring</button></div>
      {missingList ? <p>This list was deleted or is not available to your account. <button className="stage-link" onClick={() => update({list:"all"})}>View your watchlists</button></p> : !scope.length ? <p className="watchlist-empty">{!lists.length ? "Create your first watchlist above." : "No securities saved in this selection."} Find a stock on <Link href="/market">Market</Link> or <Link href="/screener">Screener</Link>, then use Add to watchlist.</p> : !visible.length ? <p className="watchlist-empty">No securities in this category for the comparison sessions. <button className="stage-link" onClick={() => update({category:"all"})}>Show all securities in this selection</button></p> : <WatchlistStockTable id={state.list} name={selected?.name ?? "All watched securities"} rows={visible} lists={lists} state={state} onSort={sort => update({sort,direction:sort === state.sort ? state.direction === "asc" ? "desc" : "asc" : sort === "symbol" ? "asc" : "desc"})}/>}
      {scope.length > 0 && <p className="watch-preview-note">Recent-close previews cover the same last 20 eligible stored market sessions, with independent price scales. Gaps are unavailable. Expand a preview for exact dates, closes and session research links.</p>}
    </section>
    {lists.length > 0 && <details className="watch-manage-lists"><summary>Manage your watchlists · {lists.length}</summary>{lists.map(list => <WatchlistCard key={list.id} id={list.id} name={list.name} count={list.items.length}><button className="stage-link" onClick={() => update({list:list.id,category:"all"})}>Monitor this list →</button></WatchlistCard>)}</details>}
    <footer className="watchlist-reference"><nav className="reference-links"><Link href="/learn#reading">Reading monitored activity</Link><Link href="/learn/glossary">Metric definitions</Link></nav><p>Daily / end-of-day stored data. Refresh attention remains visible beside each security.</p></footer></div>
  </>;
}

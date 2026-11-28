import { FreshnessSummary } from "@/components/market/freshness-summary";


import { AppliedFilters } from "@/components/screener/applied-filters";
import { MarketDataNotice } from "@/components/market-data-notice";
import type { Metadata } from "next";
import Link from "next/link";
import { ScreenerFilterForm } from "@/components/screener/filter-form";
import { ScreenerResultsTable } from "@/components/screener/results-table";
import { ScreenerCensus } from "@/components/screener/census";
import { parseScreenerQuery, type QueryParams } from "@/lib/screener/filters";
import { screenRows } from "@/lib/screener/evaluate";
import { getUnusualActivity } from "@/lib/unusual-activity/query";

export const metadata: Metadata = { title: "Screener" };
export const dynamic = "force-dynamic";

export default async function ScreenerPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const params = await searchParams;
  const { state, errors } = parseScreenerQuery(params);
  const report = errors.length ? null : await getUnusualActivity();
  if (report?.status === "error") throw new Error("Screener data could not be loaded.");
  const results = report ? screenRows(report.rows, state) : null;
  const incomplete = results?.excluded.filter((item) => item.status === "unavailable" || item.status === "failed") ?? [];
  return <div className="screen-page archive-page">
    <section className="screener-opening" aria-labelledby="screener-heading">
      <header className="screener-dateline"><span>Screener / Tracked universe</span><span>{report ? `${report.rows.length} tracked US stocks` : "Conditions need correction"} · Daily / EOD · Same metrics as Market and Stock Detail</span></header>
      <div className="screener-reading">
        <div><h1 id="screener-heading">Screener</h1><p>Filter QuantSignal’s tracked stocks by performance, volume and historical activity.</p></div>
        {results && <p className="screener-count"><strong className="numeric">{results.matches.length}</strong><span>of {results.counts.total} match<br/>every active condition</span></p>}
      </div>
      <AppliedFilters state={state} />
      {results && <ScreenerCensus results={results} />}
      {results && <a href="#screener-results-heading" className="screener-jump">Jump to {results.matches.length} results <span aria-hidden="true">↓</span></a>}
    </section>
    <div className="screener-sheet">
    {report && <FreshnessSummary rows={report.rows} />}
    <div className="screener-workspace">
    <ScreenerFilterForm params={params} state={state} errors={errors} />
    {results && <section aria-labelledby="screener-results-heading" className="screener-results">
      <div><h2 id="screener-results-heading">Matches ({results.matches.length})</h2><p className="mt-2 text-sm text-slate-600">{results.counts.total} securities screened · {results.counts.nonMatching} do not match · {results.counts.unavailable} lack an active filter’s data · {results.counts.failed} failed to load.</p><details className="mt-1 text-xs text-slate-500"><summary>How results work</summary><p>With no active filters, all successfully loaded tracked stocks appear, including those without history. Sort any column; unavailable values stay last.</p></details></div>
      {results.matches.length > 0 ? <ScreenerResultsTable rows={results.matches} state={state} /> : <div className="screener-empty"><h3>No matching securities</h3><p className="mt-2 text-sm text-slate-600">No evaluable securities meet every active condition. Adjust or reset the filters.{results.counts.unavailable > 0 ? " Missing data prevented some securities from being evaluated; this does not mean their values are below your thresholds." : ""}</p></div>}
      {incomplete.length > 0 && <details className="screener-coverage"><summary>Data coverage: {incomplete.length} securities could not be fully evaluated</summary><ul className="mt-3 space-y-2">{incomplete.map((item) => <li key={item.row.symbol}><Link className="font-medium text-teal-800 underline" href={`/stocks/${encodeURIComponent(item.row.symbol)}`}>{item.row.symbol}</Link>: {item.status === "failed" ? "Data request failed. Try reloading the page." : `Unavailable: ${item.missing.join(", ")}.`}</li>)}</ul></details>}
    </section>}
    </div>
    <footer className="screener-reference"><nav className="reference-links"><Link href="/learn#reading">Using the research workspace</Link><Link href="/learn/glossary">Metric definitions</Link></nav><MarketDataNotice /></footer>
    </div>
  </div>;
}

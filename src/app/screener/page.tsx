import { FreshnessSummary } from "@/components/market/freshness-summary";
import { ReadingGuide } from "@/components/education/reading-guide";
import { MetricGuide } from "@/components/market/metric-guide";
import { AppliedFilters } from "@/components/screener/applied-filters";
import { MarketDataNotice } from "@/components/market-data-notice";
import type { Metadata } from "next";
import Link from "next/link";
import { ScreenerFilterForm } from "@/components/screener/filter-form";
import { ScreenerResultsTable } from "@/components/screener/results-table";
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
  return <div className="space-y-4">
    <header className="work-title"><div><p className="eyebrow">Discover / Research conditions</p><h1 className="mt-2 text-2xl font-semibold tracking-tight">Screener</h1><p className="mt-3 text-slate-600">Filter QuantSignal’s tracked stocks by performance, volume and historical activity.</p></div></header>
    <ReadingGuide page="screener" />
    {report && <FreshnessSummary rows={report.rows} />}
    <MarketDataNotice />
    {results && <a href="#screener-results-heading" className="inline-flex min-h-11 items-center text-sm font-medium text-teal-800 underline xl:hidden">Jump to {results.matches.length} results</a>}
    <div className="screener-workspace grid items-start gap-5">
    <ScreenerFilterForm params={params} state={state} errors={errors} />
    {results && <section aria-labelledby="screener-results-heading" className="min-w-0 space-y-4">
      <AppliedFilters state={state} />
      <div><h2 id="screener-results-heading" className="text-xl font-semibold">Matches ({results.matches.length})</h2><p className="mt-2 text-sm text-slate-600">{results.counts.total} securities screened · {results.counts.nonMatching} do not match · {results.counts.unavailable} lack an active filter’s data · {results.counts.failed} failed to load.</p><details className="mt-1 text-xs text-slate-500"><summary>How results work</summary><p>With no active filters, all successfully loaded tracked stocks appear, including those without history. Sort any column; unavailable values stay last.</p></details></div>
      {results.matches.length > 0 ? <ScreenerResultsTable rows={results.matches} state={state} /> : <div className="rounded-xl border border-slate-200 bg-white p-6"><h3 className="font-semibold">No matching securities</h3><p className="mt-2 text-sm text-slate-600">No evaluable securities meet every active condition. Adjust or reset the filters.{results.counts.unavailable > 0 ? " Missing data prevented some securities from being evaluated; this does not mean their values are below your thresholds." : ""}</p></div>}
      {incomplete.length > 0 && <details className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm"><summary className="cursor-pointer font-medium">Data coverage: {incomplete.length} securities could not be fully evaluated</summary><ul className="mt-3 space-y-2">{incomplete.map((item) => <li key={item.row.symbol}><Link className="font-medium text-teal-800 underline" href={`/stocks/${encodeURIComponent(item.row.symbol)}`}>{item.row.symbol}</Link>: {item.status === "failed" ? "Data request failed. Try reloading the page." : `Unavailable: ${item.missing.join(", ")}.`}</li>)}</ul></details>}
    </section>}
    </div>
    <MetricGuide />
  </div>;
}

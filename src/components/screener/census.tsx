import { screenerStockHref } from "@/lib/screener/exploration";
import type { ScreenerState } from "@/lib/screener/filters";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { screenRows } from "@/lib/screener/evaluate";

type Results = ReturnType<typeof screenRows>;
const order = { match: 0, no_match: 1, unavailable: 2, failed: 3 } as const;

/** Every screened security as one mark: the applied conditions dividing the tracked universe. Descriptive only. */
export function ScreenerCensus({ results, state }: { results: Results; state?: ScreenerState }) {
  const marks = [
    ...results.matches.map(row => ({ symbol: row.symbol, status: "match" as const })),
    ...results.excluded.map(item => ({ symbol: item.row.symbol, status: item.status })).sort((a, b) => order[a.status] - order[b.status] || a.symbol.localeCompare(b.symbol)),
  ];
  if (!marks.length) return null;
  return <figure className="screener-census">
    <div className="census-marks" role="img" aria-label={`${results.counts.total} securities screened: ${results.matches.length} match, ${results.counts.nonMatching} do not match, ${results.counts.unavailable} lack an active filter’s data, ${results.counts.failed} failed to load.`}>
      {marks.map((mark, i) => <Link key={mark.symbol} prefetch={false} href={state?screenerStockHref(mark.symbol,state):`/stocks/${encodeURIComponent(mark.symbol)}`} tabIndex={-1} aria-hidden="true" title={`${mark.symbol} · ${mark.status === "match" ? "matches" : mark.status === "no_match" ? "does not match" : mark.status === "failed" ? "failed to load" : "data unavailable"}`} className="census-mark" data-status={mark.status} style={{ "--i": i } as CSSProperties}><span>{mark.symbol}</span></Link>)}
    </div>
    <figcaption><span><b>{results.matches.length}</b> match</span><span><b>{results.counts.nonMatching}</b> do not match</span><span><b>{results.counts.unavailable}</b> unavailable</span><span><b>{results.counts.failed}</b> failed</span><span>One mark per tracked stock. Unavailable data never counts as passing or failing.</span></figcaption>
  </figure>;
}

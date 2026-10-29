"use client";
import { useState } from "react";
import Link from "next/link";
import { Sparkline } from "@/components/market/sparkline";
import type { ActivityRow } from "@/lib/unusual-activity/query";
import { activitySortOptions, sortActivity, type ActivitySort } from "@/lib/unusual-activity/sorting";
import { formatActivityValue } from "@/lib/unusual-activity/formatting";
import { ActivityReasons } from "./reasons";

export function ActivityDashboard({ rows }: { rows: ActivityRow[] }) {
  const [sort, setSort] = useState<ActivitySort>("returnZScore");
  const sorted = sortActivity(rows, sort);
  return <section aria-labelledby="activity-results-heading" className="min-w-0 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="activity-results-heading" className="text-base font-semibold"><span className="mr-2 text-amber-800">↗</span>Unusual activity <span className="ml-2 text-slate-500">{rows.length}</span></h2>
      <label className="flex flex-wrap items-center gap-2 text-xs text-slate-500">Sort results<select value={sort} onChange={event => setSort(event.target.value as ActivitySort)} className="max-w-full rounded border border-slate-200 bg-slate-50 px-2 py-2 text-xs">{activitySortOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
    </div>
    <div className="highlight-grid" role="region" aria-label="Leading flagged securities" tabIndex={0}>{sorted.slice(0, 3).map(row => <article key={row.symbol} className="highlight">
      <div className="flex items-center justify-between gap-2"><h3><Link className="text-teal-800" href={`/stocks/${encodeURIComponent(row.symbol)}`}>{row.symbol}</Link></h3><span className="numeric text-sm">{formatActivityValue(row.price, "price", row.currency)}</span></div>
      <p className="mt-1 truncate text-xs text-slate-500" title={row.name}>{row.name}</p>
      <div className="my-3 flex items-center justify-between gap-2"><span className={`numeric text-xl ${row.metrics.return1d.value !== null && row.metrics.return1d.value < 0 ? "sign-negative" : "sign-positive"}`}>{formatActivityValue(row.metrics.return1d.value, "return")}</span><Sparkline history={row.sparkline} symbol={row.symbol} /></div>
      <p className="text-[10px] text-slate-500">1D return · 1M price preview, independent scale</p>
      <p className="mt-3 border-t border-slate-200 pt-3 text-xs text-amber-800">{row.anomalies.reasons.map(reason => reason.label).join(" · ")}</p>
    </article>)}</div>
    <div className="panel overflow-hidden"><div className="section-label"><h2><span className="index">01</span>Activity monitor</h2><span className="text-[10px] text-slate-500">Engine flags · no composite score</span></div>
      <div className="overflow-x-auto" role="region" aria-label="Unusual activity comparisons" tabIndex={0}>
        <table className="activity-table min-w-[760px]"><caption className="sr-only">Flagged securities, metrics and evidence. Sorted using the selected metric.</caption><thead><tr><th scope="col">Security / session</th><th scope="col">Close</th><th scope="col">1D</th><th scope="col">20D</th><th scope="col">Rel. volume</th><th scope="col">Return z</th><th scope="col">Volatility</th><th scope="col">Why flagged</th></tr></thead>
          <tbody>{sorted.map(row => <tr key={row.symbol}><th scope="row" className="min-w-28 text-left"><Link className="font-semibold text-teal-800" href={`/stocks/${encodeURIComponent(row.symbol)}`}>{row.symbol}</Link><span className="mt-1 block text-[10px] font-normal text-slate-500">{row.priceAsOf ?? "Unavailable"}</span>{row.freshness?.status === "stale" && <span className="block text-[10px] text-amber-800">Refresh needs attention</span>}</th>
            <td>{formatActivityValue(row.price, "price", row.currency)}</td><td className={(row.metrics.return1d.value ?? 0) < 0 ? "sign-negative" : "sign-positive"}>{formatActivityValue(row.metrics.return1d.value, "return")}</td><td>{formatActivityValue(row.metrics.return20d.value, "return")}</td><td>{formatActivityValue(row.metrics.relativeVolume.value, "ratio")}</td><td>{formatActivityValue(row.anomalies.rules.find(rule => rule.id === "returnZScore")?.result.value ?? null, "z-score")}</td><td>{formatActivityValue(row.metrics.volatility20d.value, "volatility")}</td>
            <td className="min-w-52 max-w-72"><details><summary className="text-xs text-amber-800">{row.anomalies.reasons.map(reason => reason.label).join(" · ")}</summary><ActivityReasons anomalies={row.anomalies} /><p className="text-xs text-slate-500">Volume z-score {formatActivityValue(row.anomalies.rules.find(rule => rule.id === "volumeZScore")?.result.value ?? null, "z-score")}</p></details></td>
          </tr>)}</tbody></table>
      </div>
    </div>
  </section>;
}

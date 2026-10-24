"use client";

import { Sparkline } from "@/components/market/sparkline";
import Link from "next/link";
import { useState } from "react";
import type { ActivityRow } from "@/lib/unusual-activity/query";
import { activitySortOptions, sortActivity, type ActivitySort } from "@/lib/unusual-activity/sorting";
import { formatActivityValue, unavailableMessage, type ActivityFormat } from "@/lib/unusual-activity/formatting";
import type { AnomalyResult } from "@/lib/anomalies/types";
import { ActivityReasons } from "./reasons";

export function ActivityDashboard({ rows }: { rows: ActivityRow[] }) {
  const [sort, setSort] = useState<ActivitySort>("returnZScore");
  return <section aria-labelledby="activity-results-heading" className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <h2 id="activity-results-heading" className="text-xl font-semibold">Unusual activity ({rows.length})</h2>
      <label className="flex flex-wrap items-center gap-2 text-xs font-medium">Sort results
        <select value={sort} onChange={(event) => setSort(event.target.value as ActivitySort)} className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          {activitySortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
    </div>

    <div className="grid gap-4 lg:grid-cols-2">
      {sortActivity(rows, sort).map((row) => <ActivityCard key={row.symbol} row={row} />)}
    </div>
  </section>;
}

function ActivityCard({ row }: { row: ActivityRow }) {
  const ruleValue = (id: "returnZScore" | "volumeZScore"): AnomalyResult => row.anomalies.rules.find((rule) => rule.id === id)?.result ?? { value: null, reason: "insufficient_history" };
  const metrics: { label: string; result: AnomalyResult; format: ActivityFormat }[] = [
    { label: "1D return", result: row.metrics.return1d, format: "return" },
    { label: "20D return", result: row.metrics.return20d, format: "return" },
    { label: "Relative volume", result: row.metrics.relativeVolume, format: "ratio" },
    { label: "Return z-score", result: ruleValue("returnZScore"), format: "z-score" },
    { label: "Volume z-score", result: ruleValue("volumeZScore"), format: "z-score" },
    { label: "20D volatility · annualized", result: row.metrics.volatility20d, format: "volatility" },
  ];
  return <article aria-labelledby={`activity-${row.symbol}`} className="panel min-w-0 space-y-4 border-t-2 border-t-amber-500 p-4">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h3 id={`activity-${row.symbol}`} className="text-xl font-semibold"><Link href={`/stocks/${encodeURIComponent(row.symbol)}`} className="rounded text-teal-800 underline underline-offset-4">{row.symbol}</Link></h3>
        <p className="mt-1 text-sm text-slate-600">{row.name}</p>
        <p className="mt-2 text-xs text-slate-500">Analysis date: {row.anomalies.asOf ?? "Unavailable"}</p>
      </div>
      <div><p className="text-xs text-slate-500">Latest daily close · {row.currency}</p>
      {row.freshness?.status === "stale" && <p className="text-xs text-amber-800">Older session · data out of date</p>}
        <p className="mt-1 text-xl font-semibold tabular-nums">{formatActivityValue(row.price, "price", row.currency)}</p>
        {row.priceAsOf && <p className="mt-1 text-xs text-slate-500">Price date: {row.priceAsOf}</p>}
      </div>
    </div>
    <div className="flex items-center justify-between gap-3 border-y border-slate-100 py-2"><span className="text-xs text-slate-500">1M close history · independent scale</span><Sparkline history={row.sparkline} symbol={row.symbol} /></div>
    <ActivityReasons anomalies={row.anomalies} />
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {metrics.map((metric) => <div key={metric.label}>
        <dt className="text-xs text-slate-500">{metric.label}</dt>
        <dd className="mt-1 text-sm font-semibold tabular-nums" title={unavailableMessage(metric.result.reason)}>{formatActivityValue(metric.result.value, metric.format)}</dd>
        {metric.result.reason && <dd className="mt-1 text-xs text-slate-500">{unavailableMessage(metric.result.reason)}</dd>}
      </div>)}
    </dl>
    <Link href={`/stocks/${encodeURIComponent(row.symbol)}`} className="inline-block rounded text-sm font-medium text-teal-800 underline">Analyze {row.symbol}</Link>
  </article>;
}

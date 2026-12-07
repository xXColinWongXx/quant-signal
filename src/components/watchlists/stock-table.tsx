"use client";

import { MetricHelp, ColumnHelp } from "@/components/education/metric-help";

import { SecurityIdentity } from "@/components/market/security-identity";
import { unavailableMessage } from "@/lib/unusual-activity/formatting";
import { sessionLabel } from "@/lib/session-label";

import { ActivityBadges, UnavailableValue } from "@/components/market/presentation";
import Link from "next/link";
import { useId, useState } from "react";
import type { WatchlistRow } from "@/lib/watchlists/rows";
import { sortWatchlistRows, type SortDirection, type SortKey } from "@/lib/watchlists/sorting";
import type { MetricResult } from "@/lib/metrics/types";
import { RecentCloses } from "./recent-closes";
import { monitoringLabels, watchlistStockHref, type MonitoringState } from "@/lib/watchlists/monitoring";
import type { SavedWatchlist } from "@/lib/watchlists/repository";
import { MutationForm } from "./mutation-form";
import { directionClass } from "@/lib/semantic-colors";

const columns: { key: SortKey; label: string }[] = [
  { key: "symbol", label: "Symbol / company" }, { key: "price", label: "Price" },
  { key: "return1d", label: "1D return" }, { key: "return20d", label: "20D return" },
  { key: "relativeVolume", label: "Relative volume" }, { key: "volatility20d", label: "20D volatility" },
];
const percent = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signedPercent = new Intl.NumberFormat("en-US", { style: "percent", signDisplay: "exceptZero", minimumFractionDigits: 2, maximumFractionDigits: 2 });
function MetricCell({ result, format, signed = false }: { result: MetricResult; format: (value: number) => string; signed?: boolean }) {
  return result.value === null ? <UnavailableValue reason={unavailableMessage(result.reason)} />
    : <span className={`tabular-nums ${signed ? directionClass(result.value) : ""}`}>{format(result.value)}</span>;
}

export function WatchlistStockTable({ id, name, rows, state, onSort, lists = [] }: { id: string; name: string; rows: WatchlistRow[]; state?: MonitoringState; onSort?: (key: SortKey) => void; lists?: SavedWatchlist[] }) {
  const scrollHintId = useId();
  const [localKey, setKey] = useState<SortKey>("symbol");
  const [localDirection, setDirection] = useState<SortDirection>("asc");
  const key = state?.sort ?? localKey, direction = state?.direction ?? localDirection;
  function sort(next: SortKey) {
    if (onSort) { onSort(next); return; }
    setDirection(next === key ? direction === "asc" ? "desc" : "asc" : next === "symbol" ? "asc" : "desc");
    setKey(next);
  }
  if (!rows.length) return <p className="watchlist-empty">No stocks saved yet. Use stock search above, open a stock, and choose <strong>Add to watchlist</strong>. <Link href="/screener" className="text-teal-800 underline">Explore supported stocks</Link>.</p>;
  return <>
    <p id={scrollHintId} className="text-xs leading-5 text-slate-500">Scroll horizontally to see all metrics and stock actions. The security column stays visible.</p>
    <div className="max-h-[70vh] max-w-full overflow-auto overscroll-contain table-surface" role="region" aria-label={`${name} stocks`} aria-describedby={scrollHintId} tabIndex={0}>
      <table className="data-table w-full min-w-[900px] text-left text-sm">
        <caption className="sr-only">{name}: saved stocks and daily metrics. Use column buttons to sort. Unavailable values sort last.</caption>
        <thead className="sticky top-0 z-20"><tr>
          {columns.map((column) => <th key={column.key} scope="col" aria-sort={key === column.key ? direction === "asc" ? "ascending" : "descending" : "none"} className={`px-4 py-3 font-medium ${column.key === "symbol" ? "sticky left-0 z-10 w-36 min-w-36 max-w-36 bg-[var(--paper)] sm:w-48 sm:min-w-48 sm:max-w-48" : ""}`}>
            <button className="sort-link min-h-11 text-left" onClick={() => sort(column.key)}>{column.label}<span aria-hidden="true"> {key === column.key ? direction === "asc" ? "↑" : "↓" : "↕"}</span></button><ColumnHelp metric={column.key} />
          </th>)}
          {state && <th scope="col" className="px-4 py-3 font-medium">Session change / recent closes</th>}
          <th scope="col" className="px-4 py-3 font-medium"><MetricHelp id="anomaly" label="Activity" /></th>
          <th scope="col" className="px-4 py-3 font-medium">Manage</th>
        </tr></thead>
        <tbody className="divide-y divide-slate-100">{sortWatchlistRows(rows, key, direction).map((row) => <tr key={row.symbol}>
          <th scope="row" className="sticky left-0 z-10 w-36 min-w-36 max-w-36 break-words bg-[var(--paper)] px-3 py-4 font-normal sm:w-48 sm:min-w-48 sm:max-w-48 sm:px-4">
            <SecurityIdentity symbol={row.symbol} name={row.name} href={state ? watchlistStockHref(row.symbol, state) : undefined} />
            <span className="mt-1 block text-xs text-slate-500">{row.dataError ? "Data could not load. Refresh to retry." : row.metrics.asOf ? `Metrics · ${sessionLabel(row.metrics.asOf)}` : "History unavailable"}</span>
            {row.freshness?.status === "stale" && <span className="block text-xs text-amber-800">Refresh needs attention</span>}
          </th>
          <td className="px-4 py-4 tabular-nums">{row.price === null ? <span className="text-slate-500">Unavailable</span> : <>{new Intl.NumberFormat("en-US", { style: "currency", currency: row.currency }).format(row.price)}<span className="mt-1 block text-xs text-slate-500">{sessionLabel(row.priceAsOf)}</span></>}</td>
          <td className="px-4 py-4"><MetricCell result={row.metrics.return1d} format={signedPercent.format} signed /></td>
          <td className="px-4 py-4"><MetricCell result={row.metrics.return20d} format={signedPercent.format} signed /></td>
          <td className="px-4 py-4"><MetricCell result={row.metrics.relativeVolume} format={(value) => `${value.toFixed(2)}x`} /></td>
          <td className="px-4 py-4"><MetricCell result={row.metrics.volatility20d} format={percent.format} /></td>
          {state && <td className="px-4 py-4 watch-change"><strong>{monitoringLabels[row.monitoring?.transition ?? "unavailable"]}</strong>
            <details><summary>Comparison evidence</summary><p>{row.monitoring?.unavailable ?? "Security-level status compares complete anomaly assessments in both sessions."}</p><p>Previous: {row.monitoring?.previousReasons.join(", ") || (row.monitoring?.transition === "unavailable" ? "Comparison unavailable" : "No configured conditions triggered")}</p><p>Current: {row.monitoring?.currentReasons.join(", ") || (row.anomalies.evaluatedRules < row.anomalies.rules.length ? "Assessment incomplete" : "No configured conditions triggered")}</p>{row.monitoring?.transition === "unavailable" ? <p>Reason changes cannot be assessed.</p> : <p>Reason changes: added {row.monitoring?.added.join(", ") || "none"}; removed {row.monitoring?.removed.join(", ") || "none"}. Persistent security activity can have different reasons.</p>}</details>
            <RecentCloses symbol={row.symbol} points={row.recentCloses ?? []} state={state}/>
          </td>}
          <td className="px-4 py-4"><ActivityBadges snapshot={row.anomalies} /></td>
          <td className="px-4 py-4"><details className="row-actions"><summary aria-label={`Actions for ${row.symbol}`}>Actions</summary>{(lists.length ? lists.filter(list => (id === "all" || list.id === id) && list.items.some(item => item.symbol === row.symbol)) : [{id, name}]).map(list => <MutationForm key={list.id} command="remove" label={`Remove ${row.symbol} from ${list.name}`} confirmation={`Remove ${row.symbol} from “${list.name}”? You can add it again later.`}>
            <input type="hidden" name="id" value={list.id} /><input type="hidden" name="symbol" value={row.symbol} />
          </MutationForm>)}</details></td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="text-xs leading-5 text-slate-500">Volatility is annualized from 20 daily returns. Relative volume needs the current volume and 20 prior sessions; missing volume remains unavailable. Other unavailable metrics lack sufficient valid history. Unavailable values sort last in both directions.</p>
  </>;
}

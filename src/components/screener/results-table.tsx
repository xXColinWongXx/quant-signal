import { screenerStockHref } from "@/lib/screener/exploration";
import { ColumnHelp } from "@/components/education/metric-help";

import { SecurityIdentity } from "@/components/market/security-identity";
import { sessionLabel } from "@/lib/session-label";
import { MetricValue, UnavailableValue } from "@/components/market/presentation";
import { useId } from "react";
import Link from "next/link";
import type { ActivityRow } from "@/lib/unusual-activity/query";
import { formatActivityValue, unavailableMessage, type ActivityFormat } from "@/lib/unusual-activity/formatting";
import { screenerMetric, smaComparison } from "@/lib/screener/evaluate";
import { screenerUrl, smaFilters, type NumericKey, type ScreenerState, type SortKey } from "@/lib/screener/filters";

const columns: { key: NumericKey; label: string; format: ActivityFormat }[] = [
  { key: "return1d", label: "1D return", format: "return" },
  { key: "return20d", label: "20D return", format: "return" },
  { key: "relVolume", label: "Relative volume", format: "ratio" },
  { key: "volatility", label: "20D volatility · annualized", format: "volatility" },
  { key: "returnZScore", label: "Return z-score", format: "z-score" },
  { key: "volumeZScore", label: "Volume z-score", format: "z-score" },
];

export function ScreenerResultsTable({ rows, state }: { rows: ActivityRow[]; state: ScreenerState }) {
  const scrollHintId = useId();
  function heading(key: SortKey, label: string, active = false) {
    const selected = state.sort === key;
    const direction = selected ? state.direction === "asc" ? "desc" : "asc" : key === "symbol" ? "asc" : "desc";
    return <th key={key} scope="col" aria-sort={selected ? state.direction === "asc" ? "ascending" : "descending" : "none"} className={`px-4 py-3 font-medium ${key === "symbol" ? "sticky left-0 z-10 w-36 min-w-36 max-w-36 bg-[var(--paper)] sm:w-48 sm:min-w-48 sm:max-w-48" : ""} ${active ? "column-active" : ""}`}>
      <Link prefetch={false} href={`${screenerUrl({ ...state, sort: key, direction })}#screener-results-heading`} className="sort-link"><span className="sort-label">{label.split(" · ").map((part, index) => <span key={part}>{index > 0 && " · "}<span className="whitespace-nowrap">{part}</span></span>)}</span><span aria-hidden="true"> {selected ? state.direction === "asc" ? "↑" : "↓" : "↕"}</span></Link>
      <ColumnHelp metric={key} />
      {active && <span className="filter-active">Filter active</span>}
    </th>;
  }
  return <>
    <p id={scrollHintId} className="text-xs leading-5 text-slate-500">Scroll horizontally to see all metrics. The security column stays visible.</p>
    <div className="max-h-[70vh] max-w-full overflow-auto overscroll-contain table-surface" role="region" aria-label="Screener results" aria-describedby={scrollHintId} tabIndex={0}>
    <table className="data-table w-full min-w-[1250px] text-left text-sm">
      <caption className="sr-only">Matching securities. Column links sort results and preserve filters. Unavailable values sort last.</caption>
      <thead className="sticky top-0 z-20"><tr>
        {heading("symbol", "Symbol / company")}{heading("price", "Price")}
        {columns.map((column) => heading(column.key, column.label, !!state.numeric[column.key]))}
        {smaFilters.map((key) => heading(key, key === "aboveSma20" ? "Price vs. SMA20" : "Price vs. SMA50", state.sma[key] !== undefined))}
      </tr></thead>
      <tbody className="divide-y divide-slate-100">{rows.map((row) => <tr key={row.symbol}>
        <th scope="row" className="sticky left-0 z-10 w-36 min-w-36 max-w-36 break-words bg-[var(--paper)] px-3 py-4 font-normal sm:w-48 sm:min-w-48 sm:max-w-48 sm:px-4">
          <SecurityIdentity symbol={row.symbol} name={row.name} href={screenerStockHref(row.symbol,state)} />
          <span className="mt-1 block text-xs text-slate-500">{row.metrics.asOf ? `Metrics · ${sessionLabel(row.metrics.asOf)}` : "History unavailable"}</span>
          {row.freshness?.status === "stale" && <span className="block text-xs text-amber-800">Refresh needs attention</span>}
        </th>
        <td className="px-4 py-4 tabular-nums">{formatActivityValue(row.price, "price", row.currency)}{row.priceAsOf && <span className="mt-1 block text-xs text-slate-500">{sessionLabel(row.priceAsOf)}</span>}</td>
        {columns.map((column) => {
          const result = screenerMetric(row, column.key);
          return <td key={column.key} className="px-4 py-4 tabular-nums" title={unavailableMessage(result.reason)}>{result.value === null ? <UnavailableValue reason={unavailableMessage(result.reason)} /> : <MetricValue value={result.value} format={column.format} />}</td>;
        })}
        {smaFilters.map((key) => {
          const comparison = smaComparison(row, key);
          const sma = key === "aboveSma20" ? row.metrics.sma20 : row.metrics.sma50;
          return <td key={key} className="px-4 py-4" title={comparison.reason ?? ""}>{comparison.value === null ? <UnavailableValue reason={comparison.reason ?? "The required comparison data is unavailable."} /> : comparison.value ? "Above" : "At or below"}
            {sma.value !== null && <span className="mt-1 block text-xs text-slate-500">SMA: {formatActivityValue(sma.value, "price", row.currency)}</span>}
          </td>;
        })}
      </tr>)}</tbody>
    </table>
  </div>
  </>;
}

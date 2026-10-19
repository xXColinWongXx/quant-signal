"use client";

import { useId, useState } from "react";
import { pricesForTimeframe, type PricePoint, type Timeframe } from "@/lib/market-data/prices";

export function PriceChart({ history, symbol, currency = "USD" }: { history: PricePoint[]; symbol: string; currency?: string }) {
  const [timeframe, setTimeframe] = useState<Timeframe>("1M");
  const titleId = useId();
  const window = pricesForTimeframe(history, timeframe);
  const points = window.filter((point): point is PricePoint & { close: number } => point.close !== null);
  const gaps = window.length !== points.length;
  const first = points[0];
  const last = points[points.length - 1];
  const min = points.length ? Math.min(...points.map((point) => point.close)) : 0;
  const max = points.length ? Math.max(...points.map((point) => point.close)) : 0;
  const padding = Math.max((max - min) * 0.1, 1);
  const low = min - padding;
  const high = max + padding;
  const start = first ? Date.parse(first.date) : 0;
  const duration = last ? Date.parse(last.date) - start : 0;
  const x = (point: PricePoint) => 64 + (duration ? (Date.parse(point.date) - start) / duration : 0.5) * 712;
  const y = (value: number) => 24 + (high - value) / (high - low) * 232;
  const line = points.map((point) => `${x(point)},${y(point.close)}`).join(" ");

  return (
    <section aria-labelledby={titleId} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id={titleId} className="text-xl font-semibold tracking-tight">Price history</h2>
          <p className="mt-1 text-sm text-slate-500">Daily closes · {currency}</p>
        </div>
        <div role="group" aria-label="Chart timeframe" className="flex gap-1 rounded-lg bg-slate-100 p-1">
          {(["1M", "3M", "1Y"] as const).map((range) => (
            <button key={range} type="button" aria-pressed={timeframe === range} onClick={() => setTimeframe(range)}
              className={`min-h-11 rounded-md px-3 py-2 text-sm font-medium ${timeframe === range ? "bg-white text-teal-800 shadow-sm" : "text-slate-600 hover:bg-white/60"}`}>
              {range}
            </button>
          ))}
        </div>
      </div>
      {points.length < 2 ? (
        <p role="status" className="py-16 text-center text-slate-600">Not enough price history to draw a chart for this period.</p>
      ) : (
        <>
          <p role="status" className="mt-5 text-sm text-slate-500">{first.date} to {last.date} · {points.length} observations</p>
          {gaps && <p className="text-sm text-amber-800">Some closes are missing; the connecting line is omitted to avoid bridging data gaps.</p>}
          <div className="mt-4 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-1 sm:block">
            <div aria-hidden="true" className="flex h-56 flex-col justify-between pb-5 pt-3 text-xs tabular-nums text-slate-500 sm:hidden">
              {[high, (low + high) / 2, low].map((value) => <span key={value}>{value.toFixed(2)}</span>)}
            </div>
          <svg preserveAspectRatio="none" viewBox="0 0 800 290" role="img" aria-label={`${symbol} daily closing prices in ${currency}, ${timeframe}, ${first.date} to ${last.date}. Starts at ${first.close.toFixed(2)} and ends at ${last.close.toFixed(2)}.`} className="h-56 w-full min-w-0 sm:aspect-[800/290] sm:h-auto">
            {[low, (low + high) / 2, high].map((value) => (
              <g key={value}>
                <line x1="64" x2="776" y1={y(value)} y2={y(value)} stroke="#e2e8f0" />
                <text className="hidden sm:block" x="54" y={y(value) + 4} textAnchor="end" fill="#64748b" fontSize="12">{value.toFixed(2)}</text>
              </g>
            ))}
            {!gaps && <polyline points={line} fill="none" stroke="#0f766e" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
            <text className="hidden sm:block" x="64" y="283" fill="#64748b" fontSize="12">{first.date}</text>
            <text className="hidden sm:block" x="776" y="283" textAnchor="end" fill="#64748b" fontSize="12">{last.date}</text>
          </svg>
          </div>
          <div aria-hidden="true" className="mt-1 flex flex-wrap justify-between gap-2 text-xs tabular-nums text-slate-500 sm:hidden"><span>{first.date}</span><span>{last.date}</span></div>
          <details className="mt-4 text-sm text-slate-600">
            <summary className="w-fit cursor-pointer rounded text-teal-800">View price data</summary>
            <div className="mt-3 max-h-64 overflow-auto" role="region" aria-label={`${symbol} price observations`} tabIndex={0}>
              <table className="w-full text-left tabular-nums">
                <caption className="sr-only">{symbol} daily prices for {timeframe}</caption>
                <thead><tr><th scope="col" className="py-2">Date</th><th scope="col" className="py-2 text-right">Close ({currency})</th></tr></thead>
                <tbody>{points.map((point) => <tr key={point.date} className="border-t border-slate-100"><td className="py-2">{point.date}</td><td className="py-2 text-right">{point.close.toFixed(2)}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}

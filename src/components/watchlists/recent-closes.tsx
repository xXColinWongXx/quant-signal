import Link from "next/link";
import type { PricePoint } from "@/lib/market-data/prices";
import { watchlistStockHref, type MonitoringState } from "@/lib/watchlists/monitoring";

/** Gaps stay gaps; every security uses the same session window and its own price scale. */
export function RecentCloses({ symbol, points, state }: { symbol: string; points: PricePoint[]; state: MonitoringState }) {
  const values = points.flatMap(point => point.close !== null && Number.isFinite(point.close) && point.close > 0 ? [point.close] : []);
  if (!values.length) return <span>Recent closes unavailable</span>;
  const low = Math.min(...values), high = Math.max(...values);
  const x = (i: number) => 4 + i / Math.max(1, points.length - 1) * 112;
  const y = (v: number) => high === low ? 20 : 36 - (v - low) / (high - low) * 32;
  const valid = (p: PricePoint) => p.close !== null && Number.isFinite(p.close) && p.close > 0;
  return <details className="watch-recent"><summary aria-label={`Inspect ${symbol} recent closes`}>
    <svg viewBox="0 0 120 40" role="img" aria-label={`${symbol}: ${values.length} of ${points.length} recent session closes; independent price scale; gaps are unavailable.`}>
      {points.map((point, i) => valid(point) ? <g key={point.date}><circle cx={x(i)} cy={y(point.close!)} r="1.5"/>{i > 0 && valid(points[i - 1]) && <line x1={x(i - 1)} y1={y(points[i - 1].close!)} x2={x(i)} y2={y(point.close!)} />}</g> : <text key={point.date} x={x(i)} y="23" textAnchor="middle">×</text>)}
    </svg><span>{values.length}/{points.length} closes · Inspect</span>
  </summary><p>{points[0]?.date} → {points.at(-1)?.date}. Independent scale. Missing closes are gaps. Links analyze that session; membership stays current.</p>
  <ul>{points.map(point => <li key={point.date}>{valid(point) ? <Link prefetch={false} href={watchlistStockHref(symbol, state, point.date)}>{point.date} · {point.close!.toFixed(2)}</Link> : `${point.date} · Unavailable`}</li>)}</ul></details>;
}

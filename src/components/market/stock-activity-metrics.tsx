import type { AnomalySnapshot } from "@/lib/anomalies";
import { MetricValue, PercentileScale } from "./presentation";

export function StockActivityMetrics({ snapshot, volatility, relativeVolume }: { snapshot: AnomalySnapshot; volatility: number | null; relativeVolume: number | null }) {
  const percentile = snapshot.rules.find(rule => rule.id === "volatilityPercentile")?.result.value ?? null;
  return <section aria-label="Activity metrics" className="mb-6 border-y border-slate-200 py-5">
    <h3 className="font-semibold">Activity</h3>
    <dl className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div><dt className="text-sm text-slate-500">Relative volume</dt><dd className="mt-2 text-2xl font-semibold"><MetricValue value={relativeVolume} format="ratio" /></dd><dd className="mt-2 text-xs text-slate-500">1× = prior 20-session average</dd></div>
      <div><dt className="text-sm text-slate-500">20D realized volatility</dt><dd className="mt-2 text-2xl font-semibold"><MetricValue value={volatility} format="volatility" /></dd><dd className="mt-2 text-xs text-slate-500">Annualized · 20 daily returns</dd><dd><PercentileScale value={percentile} /></dd></div>
      {(["returnZScore", "volumeZScore"] as const).map(id => { const rule = snapshot.rules.find(rule => rule.id === id); return <div key={id}><dt className="text-sm text-slate-500">{id === "returnZScore" ? "Return z-score" : "Volume z-score"}</dt><dd className="mt-2 text-2xl font-semibold"><MetricValue value={rule?.result.value ?? null} format="z-score" /></dd><dd className="mt-2 text-xs text-slate-500">{rule?.baseline ?? "Historical baseline unavailable"}</dd></div>; })}
    </dl>
  </section>;
}

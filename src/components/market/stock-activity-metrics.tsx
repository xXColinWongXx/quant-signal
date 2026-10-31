import type { AnomalySnapshot } from "@/lib/anomalies";
import { MetricValue, PercentileScale } from "./presentation";
export function StockActivityMetrics({ snapshot, volatility, relativeVolume }: { snapshot: AnomalySnapshot; volatility: number | null; relativeVolume: number | null }) {
  const percentile = snapshot.rules.find(rule => rule.id === "volatilityPercentile")?.result.value ?? null;
  return <section aria-label="Activity metrics"><h3 className="eyebrow mb-2">Activity & risk</h3><dl><div className="metric-row"><dt>Relative volume <span title="1× is the prior 20-session average">/ 1× baseline</span></dt><dd><MetricValue value={relativeVolume} format="ratio" /></dd></div><div className="metric-row"><dt>20D realized volatility</dt><dd><MetricValue value={volatility} format="volatility" /></dd></div></dl><p className="mt-2 text-[11px] text-slate-500">Annualized volatility · rank in its own history</p><PercentileScale value={percentile} /></section>;
}

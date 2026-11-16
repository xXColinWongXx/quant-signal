import { MetricHelp } from "@/components/education/metric-help";
import type { AnomalySnapshot } from "@/lib/anomalies";
import { MetricValue, PercentileScale } from "./presentation";
export function StockActivityMetrics({ snapshot, volatility, relativeVolume }: { snapshot: AnomalySnapshot; volatility: number | null; relativeVolume: number | null }) {
  const percentile = snapshot.rules.find(rule => rule.id === "volatilityPercentile")?.result.value ?? null;
  return <section aria-label="Activity metrics"><h3 className="eyebrow mb-2">Activity & variability</h3><dl><div className="metric-row"><dt><MetricHelp id="relativeVolume" value={relativeVolume} /></dt><dd><MetricValue value={relativeVolume} format="ratio" /></dd></div><div className="metric-row"><dt><MetricHelp id="volatility20d" value={volatility} /></dt><dd><MetricValue value={volatility} format="volatility" /></dd></div></dl><p className="mt-2 text-[11px] text-slate-500">Annualized volatility · rank in its own history</p><MetricHelp id="volatilityPercentile" value={percentile} /><PercentileScale value={percentile} /></section>;
}

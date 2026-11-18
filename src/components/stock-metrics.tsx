import { MetricHelp } from "@/components/education/metric-help";
import { concepts, type Concept, type ConceptId } from "@/lib/education/concepts";
import { UnavailableValue } from "@/components/market/presentation";

import { sessionLabel } from "@/lib/session-label";
import type { ReactNode } from "react";
import type { MetricSnapshot } from "@/lib/metrics";
import type { MetricResult, UnavailableReason } from "@/lib/metrics/types";

const explanations: Record<UnavailableReason, string> = {
  insufficient_history: "Not enough observations for this window.",
  invalid_date: "History contains an invalid date.",
  duplicate_date: "History contains duplicate dates.",
  missing_evaluation_date: "No observation for the evaluation date.",
  missing_close: "A closing price is missing in this window.",
  invalid_close: "A closing price is invalid in this window.",
  missing_volume: "Volume data not supplied for this window.",
  invalid_volume: "A volume value is invalid in this window.",
  zero_volume_baseline: "The prior 20 volumes average to zero.",
  non_finite_result: "The result exceeds supported numeric limits.",
};

export function StockMetrics({ metrics, currency, activity, quote }: { metrics: MetricSnapshot; currency: string; activity?: ReactNode; quote?: { price: number; asOf: string } | null }) {
  const percent = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const signedPercent = new Intl.NumberFormat("en-US", { style: "percent", signDisplay: "exceptZero", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const price = new Intl.NumberFormat("en-US", { style: "currency", currency });
  const cards: { id: ConceptId; label: string; result: MetricResult; format: (value: number) => string }[] = [
    { id: "return1d", label: "1D return", result: metrics.return1d, format: signedPercent.format },
    { id: "return5d", label: "5D return", result: metrics.return5d, format: signedPercent.format },
    { id: "return20d", label: "20D return", result: metrics.return20d, format: signedPercent.format },
    { id: "sma20", label: "SMA20", result: metrics.sma20, format: price.format },
    { id: "sma50", label: "SMA50", result: metrics.sma50, format: price.format },
    { id: "relativeVolume", label: "Relative volume", result: metrics.relativeVolume, format: (value) => `${value.toFixed(2)}x` },
    { id: "volatility20d", label: "20D realized volatility", result: metrics.volatility20d, format: percent.format },
  ];

  return <section aria-labelledby="stock-metrics-heading" className="panel overflow-hidden">
    <div className="section-label"><h2 id="stock-metrics-heading"><span className="index">02</span>Quantitative context</h2><span className="text-[11px] text-slate-500">{sessionLabel(metrics.asOf)} · chart range does not change metrics</span></div>
    <div className="metric-grid">
      {[{ title: "Performance", cards: cards.slice(0, 3) }, { title: "Trend", cards: cards.slice(3, 5) }].map(group => <section key={group.title} className="metric-group"><h3 className="eyebrow mb-2">{group.title}</h3><dl>{group.cards.map(({id,label,result,format}) => <div className="metric-row" key={label}><dt><MetricHelp id={id} value={result.value} price={quote?.asOf === metrics.asOf ? quote?.price : null} /></dt><dd className={group.title === "Performance" && result.value !== null ? result.value < 0 ? "sign-negative" : result.value > 0 ? "sign-positive" : "" : ""}>{result.value === null ? <UnavailableValue reason={explanations[result.reason]} /> : format(result.value)}</dd></div>)}</dl></section>)}
      <div className="metric-group">{activity ?? <><h3 className="eyebrow">Activity</h3><dl>{cards.slice(5).map(card => <div className="metric-row" key={card.label}><dt><MetricHelp id={card.id} value={card.result.value} /></dt><dd>{card.result.value === null ? "Unavailable" : card.format(card.result.value)}</dd></div>)}</dl></>}</div>
    </div>
    <details className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500"><summary className="w-fit text-teal-800">Calculation details</summary><div className="mt-3 space-y-2 leading-6">{cards.map(card => <p key={card.id}>{card.label}: {(concepts[card.id] as Concept).formula ?? concepts[card.id].short}</p>)}<p>The chart timeframe does not change these metrics. Missing values are not filled or skipped. Data uses completed daily observations. Missing volume or closes remain unavailable.</p>{cards.filter(card => card.result.reason).map(card => <p key={card.label}>{card.label}: {explanations[card.result.reason!]}</p>)}</div></details>
  </section>;
}

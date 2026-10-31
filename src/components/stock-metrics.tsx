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

export function StockMetrics({ metrics, currency, activity }: { metrics: MetricSnapshot; currency: string; activity?: ReactNode }) {
  const percent = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const signedPercent = new Intl.NumberFormat("en-US", { style: "percent", signDisplay: "exceptZero", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const price = new Intl.NumberFormat("en-US", { style: "currency", currency });
  const cards: { label: string; result: MetricResult; format: (value: number) => string; description: string }[] = [
    { label: "1D return", result: metrics.return1d, format: signedPercent.format, description: "Compared with the previous session." },
    { label: "5D return", result: metrics.return5d, format: signedPercent.format, description: "Compared with 5 sessions earlier." },
    { label: "20D return", result: metrics.return20d, format: signedPercent.format, description: "Compared with 20 sessions earlier." },
    { label: "SMA20", result: metrics.sma20, format: price.format, description: `Mean of the latest 20 closes · ${currency}.` },
    { label: "SMA50", result: metrics.sma50, format: price.format, description: `Mean of the latest 50 closes · ${currency}.` },
    { label: "Relative volume", result: metrics.relativeVolume, format: (value) => `${value.toFixed(2)}x`, description: "Current volume / prior 20-volume mean." },
    { label: "20D realized volatility", result: metrics.volatility20d, format: percent.format, description: "Annualized · 20 simple daily returns." },
  ];

  return <section aria-labelledby="stock-metrics-heading" className="panel overflow-hidden">
    <div className="section-label"><h2 id="stock-metrics-heading"><span className="index">02</span>Quantitative context</h2><span className="text-[11px] text-slate-500">{sessionLabel(metrics.asOf)} · chart range does not change metrics</span></div>
    <div className="metric-grid">
      {[{ title: "Performance", cards: cards.slice(0, 3) }, { title: "Trend", cards: cards.slice(3, 5) }].map(group => <section key={group.title} className="metric-group"><h3 className="eyebrow mb-2">{group.title}</h3><dl>{group.cards.map(({label,result,format,description}) => <div className="metric-row" key={label}><dt title={description}>{label}</dt><dd className={group.title === "Performance" && result.value !== null ? result.value < 0 ? "sign-negative" : result.value > 0 ? "sign-positive" : "" : ""}>{result.value === null ? <UnavailableValue reason={explanations[result.reason]} /> : format(result.value)}</dd></div>)}</dl><p className="mt-3 text-[11px] leading-5 text-slate-500">{group.title === "Performance" ? "Close-to-close change over 1, 5 and 20 trading observations." : "Average closing prices over 20 and 50 observations. Compare with the latest close above."}</p></section>)}
      <div className="metric-group">{activity ?? <><h3 className="eyebrow">Activity</h3><dl>{cards.slice(5).map(card => <div className="metric-row" key={card.label}><dt>{card.label}</dt><dd>{card.result.value === null ? "Unavailable" : card.format(card.result.value)}</dd></div>)}</dl></>}</div>
    </div>
    <details className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500"><summary className="w-fit text-teal-800">Calculation details</summary><div className="mt-3 space-y-2 leading-6"><p>Returns use close(t) / close(t−N) − 1. Moving averages include the evaluation close. Windows count supplied observations, not calendar days.</p><p>Relative volume excludes the evaluation session from its 20-session baseline. Volatility uses 20 simple returns (21 closes), sample standard deviation with divisor 19, and √252 annualization.</p><p>The chart timeframe does not change these metrics. Missing values are not filled or skipped. Data uses completed daily observations. Missing volume or closes remain unavailable.</p>{cards.filter(card => card.result.reason).map(card => <p key={card.label}>{card.label}: {explanations[card.result.reason!]}</p>)}</div></details>
  </section>;
}

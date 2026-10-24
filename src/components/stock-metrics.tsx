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

  return (
    <section aria-labelledby="stock-metrics-heading" className="panel p-5">
      <h2 id="stock-metrics-heading" className="text-xl font-semibold tracking-tight">Core metrics</h2>
      <p className="mt-2 text-sm text-slate-600">{metrics.asOf ? `As of ${metrics.asOf} · Completed daily sessions.` : "Metrics will be available when enough history is supplied."}</p>
      {[{ title: "Performance", cards: cards.slice(0, 3) }, { title: "Trend", cards: cards.slice(3, 5) }].map((group) => <div key={group.title} className="mt-6">
      {group.title === "Trend" && (activity ?? <dl className="mb-5 grid gap-4 sm:grid-cols-2">{cards.slice(5).map(card => <div key={card.label}><dt>{card.label}</dt><dd>{card.result.value === null ? "Unavailable" : card.format(card.result.value)}</dd></div>)}</dl>)}
      <h3 className="font-semibold">{group.title}</h3>
      <dl className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {group.cards.map(({ label, result, format, description }) => (
          <div key={label} className="border-l-2 border-slate-200 py-2 pl-4">
            <dt className="text-sm font-medium text-slate-600">{label}</dt>
            <dd className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{result.value === null ? <span className="text-lg font-medium text-slate-500">Unavailable</span> : format(result.value)}</dd>
            <dd className="mt-2 text-xs leading-5 text-slate-500">{description}{result.reason && <span className="mt-1 block text-slate-600">{explanations[result.reason]}</span>}</dd>
          </div>
        ))}
      </dl></div>)}
      <details className="mt-6 text-sm text-slate-600">
        <summary className="w-fit cursor-pointer rounded font-medium text-teal-800">Calculation details</summary>
        <div className="mt-3 space-y-2 leading-6">
          <p>Returns use close(t) / close(t−N) − 1. Moving averages include the evaluation close. Windows count supplied observations, not calendar days.</p>
          <p>Relative volume excludes the evaluation session from its 20-session baseline. Volatility uses 20 simple returns (21 closes), sample standard deviation with divisor 19, and √252 annualization.</p>
          <p>The chart timeframe does not change these metrics. Missing values are not filled or skipped. Data uses completed daily observations. Missing volume or closes remain unavailable.</p>
        </div>
      </details>
    </section>
  );
}

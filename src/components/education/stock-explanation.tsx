import Link from "next/link";
import type { AnomalySnapshot } from "@/lib/anomalies";
import type { MetricSnapshot } from "@/lib/metrics";
import type { StockPrices } from "@/lib/market-data/prices";
import { guidedAnalysis } from "@/lib/education/guided-analysis";
import { concepts } from "@/lib/education/concepts";
import { sessionLabel } from "@/lib/session-label";

export function StockExplanation({ metrics, snapshot, quote, symbol, freshness, currency }: {
  symbol: string; metrics: MetricSnapshot; snapshot: AnomalySnapshot; quote: StockPrices["quote"];
  freshness?: StockPrices["freshness"]; currency?: string;
}) {
  const analysis = guidedAnalysis({ symbol, metrics, snapshot, quote, freshness, currency });
  return <section className="border-l-2 border-teal-800 px-4 py-2" aria-labelledby="stock-explanation-heading">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="stock-explanation-heading" className="text-sm font-semibold">Guided analysis</h2>
      {analysis.asOf && <p className="text-xs text-slate-500">Stored session · <time dateTime={analysis.asOf}>{sessionLabel(analysis.asOf)}</time></p>}
    </div>
    <p className="mt-2 text-sm leading-6">{analysis.summary}</p>
    {snapshot.asOf === metrics.asOf && snapshot.status === "flagged" && <a href="#historical-context" className="mt-2 inline-block text-sm text-teal-800 underline">See how {symbol} behaved after similar historical conditions</a>}
    {analysis.notice && <p className="mt-2 text-sm text-amber-800">{analysis.notice}</p>}
    <details className="mt-2 text-sm">
      <summary className="w-fit cursor-pointer text-teal-800">Walk through the evidence</summary>
      <ol className="mt-3 divide-y divide-slate-200">{analysis.steps.map((step, index) => <li key={step.category} className="grid gap-3 py-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div><h3 className="font-medium">{index + 1}. {step.headline}</h3><p className="mt-1 text-slate-600 leading-6">{step.explanation}</p></div>
        {step.evidence.length > 0 && <dl className="space-y-2">{step.evidence.map(item => <div key={item.concept} className="flex flex-wrap items-baseline justify-between gap-2"><dt><Link className="text-teal-800 underline" href={`/learn/glossary#${item.concept}`}>{concepts[item.concept].name}</Link></dt><dd className="numeric font-medium">{item.value}</dd></div>)}</dl>}
      </li>)}</ol>
    </details>
  </section>;
}

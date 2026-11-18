import type { AnomalySnapshot } from "@/lib/anomalies";
import type { MetricSnapshot } from "@/lib/metrics";
import { stockExplanation } from "@/lib/education/interpretation";
export function StockExplanation({ metrics, snapshot, quote, symbol }: { symbol: string; metrics: MetricSnapshot; snapshot: AnomalySnapshot; quote: { price: number; asOf: string } | null }) {
  const sections = stockExplanation(metrics, snapshot, quote, symbol);
  return <section className="border-l-2 border-teal-800 px-4 py-2" aria-labelledby="stock-explanation-heading">
    <h2 id="stock-explanation-heading" className="text-sm font-semibold">Reading this session</h2>
    <p className="mt-2 text-sm">{sections[0].text}</p>
    <details className="mt-2 text-sm"><summary className="w-fit cursor-pointer text-teal-800">What stood out, supporting evidence and limits</summary>
      <dl className="mt-3 grid gap-4 md:grid-cols-2">{sections.slice(1).map(section => <div key={section.title}><dt className="font-medium">{section.title}</dt><dd className="mt-1 text-slate-600 leading-6">{section.text}</dd></div>)}</dl>
    </details>
  </section>;
}

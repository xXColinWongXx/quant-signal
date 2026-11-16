import Link from "next/link";
import { concepts, type ConceptId } from "@/lib/education/concepts";
const ids: ConceptId[] = ["return1d", "return5d", "return20d", "relativeVolume", "returnZScore", "volumeZScore", "volatility20d", "sma20", "sma50", "ranking", "anomaly"];
export function MetricGuide() {
  return <details className="metric-guide border-y border-slate-200 py-3 text-sm">
    <summary className="w-fit cursor-pointer font-medium text-teal-800">What do these metrics mean?</summary>
    <dl className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{ids.map(id => <div key={id}><dt className="font-semibold"><Link className="text-teal-800 underline" href={`/learn/glossary#${id}`}>{concepts[id].name}</Link></dt><dd>{concepts[id].short}</dd></div>)}</dl>
    <Link href="/learn" className="mt-3 inline-block text-teal-800 underline">Learn how these measurements fit together</Link>
  </details>;
}

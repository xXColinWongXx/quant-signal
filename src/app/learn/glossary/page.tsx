import type { Metadata } from "next";
import Link from "next/link";
import { concepts, conceptIds } from "@/lib/education/concepts";
import { ConceptDetails } from "@/components/education/metric-help";
export const metadata: Metadata = { title: "Metric glossary" };
export default function GlossaryPage() {
  const ids = [...conceptIds].sort((a, b) => concepts[a].name.localeCompare(concepts[b].name));
  return <div className="mx-auto max-w-4xl space-y-5"><header><p className="eyebrow">Understand / Reference</p><h1 className="text-3xl font-semibold">Metric glossary</h1><p className="mt-3 text-slate-600">Daily return means 1D return; close means the displayed session’s closing price. Windows count trading observations, not calendar days. Missing values are not zero.</p><Link href="/learn" className="mt-3 inline-block text-teal-800 underline">Back to Learn</Link></header>
    <nav aria-label="Glossary terms" className="flex flex-wrap gap-x-5 gap-y-2">{ids.map(id => <a key={id} className="text-sm text-teal-800 underline" href={`#${id}`}>{concepts[id].name}</a>)}</nav>
    {ids.map(id => <section key={id} id={id} className="panel scroll-mt-6 p-5"><h2 className="mb-3 text-lg font-semibold">{concepts[id].name}</h2><div className="text-sm text-slate-600"><ConceptDetails id={id} /></div></section>)}
  </div>;
}

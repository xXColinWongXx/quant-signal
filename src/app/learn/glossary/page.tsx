import type { Metadata } from "next";
import Link from "next/link";
import { concepts, conceptIds } from "@/lib/education/concepts";
import { ConceptDetails } from "@/components/education/metric-help";
export const metadata: Metadata = { title: "Metric glossary" };
export default function GlossaryPage() {
  const ids = [...conceptIds].sort((a, b) => concepts[a].name.localeCompare(concepts[b].name));
  return <div className="glossary-page learn-page archive-page">
    <section className="learn-opening glossary-opening" aria-labelledby="glossary-heading">
      <header className="archive-dateline"><span>Learn / Metric glossary</span><span>{ids.length} terms · Windows count trading observations</span></header>
      <div className="learn-reading"><h1 id="glossary-heading">Metric<br/>glossary.</h1><p>Daily return means 1D return; close means the displayed session’s closing price. Windows count trading observations, not calendar days. Missing values are not zero.</p><Link href="/learn" className="stage-link">Back to Learn</Link></div>
    </section>
    <div className="reading-sheet">
    <div className="reading-workspace"><nav aria-label="Glossary terms" className="reading-index"><span>Terms</span>{ids.map(id => <a key={id} href={`#${id}`}>{concepts[id].name}</a>)}</nav><div className="reading-content">
    {ids.map(id => <section key={id} id={id}><h2>{concepts[id].name}</h2><div className="glossary-entry"><ConceptDetails id={id} /></div></section>)}
  </div></div></div></div>;
}

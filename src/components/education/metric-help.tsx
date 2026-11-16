import Link from "next/link";
import { concepts, metricConcepts, type Concept, type ConceptId } from "@/lib/education/concepts";
import { interpretValue } from "@/lib/education/interpretation";

export function ConceptDetails({ id }: { id: ConceptId }) {
  const concept: Concept = concepts[id];
  return <div className="space-y-2 leading-6">
    <p>{concept.short} {concept.plain}</p>
    <p><strong>How to read it:</strong> {concept.interpretation}</p>
    <p><strong>Why it matters here:</strong> {concept.purpose}</p>
    <p><strong>Keep in mind:</strong> {concept.caveat}</p>
    {concept.formula && <p className="break-words"><strong>Calculation:</strong> {concept.formula}</p>}
    {concept.ranges && <p>{concept.ranges}</p>}
  </div>;
}
/** Native disclosure: keyboard/touch accessible, in flow so table scrolling cannot clip a popover. */
export function MetricHelp({ id, label, value }: { id: ConceptId; label?: string; value?: number | null }) {
  return <details className="metric-help">
    <summary>{label ?? concepts[id].name}<span aria-hidden="true" className="ml-1 opacity-60">ⓘ</span></summary>
    <div className="metric-help-content">
      {value !== undefined && <p className="mb-2 font-medium">{interpretValue(id, value)}</p>}
      <ConceptDetails id={id} />
      <Link className="mt-2 inline-block text-teal-800 underline" href={`/learn/glossary#${id}`}>Glossary: {concepts[id].name}</Link>
    </div>
  </details>;
}
export function ColumnHelp({ metric }: { metric: string }) {
  const id = metricConcepts[metric];
  return id ? <MetricHelp id={id} label={`About ${concepts[id].name}`} /> : null;
}

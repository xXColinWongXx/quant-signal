import type { Metadata } from "next";
import Link from "next/link";
import { lessons } from "@/lib/education/lessons";
import { MetricHelp } from "@/components/education/metric-help";
export const metadata: Metadata = { title: "Learn" };
export default function LearnPage() {
  return <div className="mx-auto max-w-4xl space-y-6">
    <header><p className="eyebrow">Understand / A field guide</p><h1 className="text-3xl font-semibold">Learn to read QuantSignal</h1><p className="mt-3 text-slate-600">Understand the measurements already on your screen. Short explanations, historical context and limits—without recommendations.</p><Link className="mt-3 inline-block text-teal-800 underline" href="/learn/glossary">Open the glossary</Link></header>
    <nav aria-label="Learn topics" className="panel p-4"><ol className="grid list-decimal gap-2 pl-5 sm:grid-cols-2">{lessons.map(lesson => <li key={lesson.id}><a className="text-teal-800 underline" href={`#${lesson.id}`}>{lesson.title}</a></li>)}</ol></nav>
    {lessons.map((lesson, index) => <section key={lesson.id} id={lesson.id} className="panel scroll-mt-6 p-5"><p className="eyebrow">Field note {String(index + 1).padStart(2, "0")}</p><h2 className="mt-2 text-xl font-semibold">{lesson.title}</h2><p className="mt-3 leading-7">{lesson.text}</p><p className="mt-3 border-l-2 border-teal-800 pl-3 text-sm leading-6"><strong>Example:</strong> {lesson.example}</p><div className="mt-4 space-y-2">{lesson.concepts.map(id => <MetricHelp key={id} id={id} />)}</div></section>)}
    <Link href="/market" className="inline-block text-teal-800 underline">Explore the Market with this context</Link>
  </div>;
}

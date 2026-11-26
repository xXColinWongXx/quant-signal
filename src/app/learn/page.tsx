import type { Metadata } from "next";
import Link from "next/link";
import { lessons } from "@/lib/education/lessons";
import { concepts } from "@/lib/education/concepts";
import { BaselineLab } from "@/components/education/baseline-lab";
export const metadata: Metadata = { title: "Learn" };
export default function LearnPage() {
 return <div><header className="learn-intro"><h1>Learn by comparing</h1><p>Start with an observation. Change the example and see why its historical baseline matters.</p></header><BaselineLab/>
 <div className="reading-workspace mt-10"><nav className="reading-index" aria-label="Learn topics">{lessons.map(lesson=><a key={lesson.id} href={`#${lesson.id}`}>{lesson.title}</a>)}<Link href="/learn/glossary">Metric glossary →</Link></nav><div className="reading-content">{lessons.map(lesson=><section key={lesson.id} id={lesson.id}><h2>{lesson.title}</h2><p className="mt-3">{lesson.text}</p><p className="mt-3 text-slate-600"><strong>For example:</strong> {lesson.example}</p><div className="reference-links">{lesson.concepts.map(id=><Link key={id} href={`/learn/glossary#${id}`}>{concepts[id].name} →</Link>)}</div></section>)}</div></div></div>;
}

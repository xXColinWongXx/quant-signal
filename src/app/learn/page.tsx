import type { Metadata } from "next";
import Link from "next/link";
import { lessons } from "@/lib/education/lessons";
import { concepts } from "@/lib/education/concepts";
import { BaselineLab } from "@/components/education/baseline-lab";
export const metadata: Metadata = { title: "Learn" };
export default function LearnPage() {
 return <div className="learn-page archive-page">
  <section className="learn-opening" aria-labelledby="learn-heading">
   <header className="archive-dateline"><span>Learn / Method</span><span>Interactive metric examples</span></header>
   <div className="learn-reading"><h1 id="learn-heading">Learn by<br/>comparing.</h1><p>Adjust the example to compare the same return or volume against different historical baselines.</p></div>
   <BaselineLab/>
  </section>
  <div className="reading-sheet">
   <div className="reading-workspace"><nav className="reading-index" aria-label="Learn topics"><span>Contents</span>{lessons.map(lesson=><a key={lesson.id} href={`#${lesson.id}`}>{lesson.title}</a>)}<Link href="/learn/glossary">Metric glossary →</Link></nav>
   <div className="reading-content">{lessons.map(lesson=><section key={lesson.id} id={lesson.id}><h2>{lesson.title}</h2><p className="reading-text">{lesson.text}</p><p className="reading-example"><strong>For example</strong>{lesson.example}</p><div className="reference-links">{lesson.concepts.map(id=><Link key={id} href={`/learn/glossary#${id}`}>{concepts[id].name} →</Link>)}</div></section>)}</div></div>
  </div>
 </div>;
}

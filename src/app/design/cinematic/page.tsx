import Link from "next/link";
import type { Metadata } from "next";
import { ArchiveArt } from "@/components/cinematic/cinematic-landing";
import styles from "@/components/cinematic/cinematic.module.css";
export const metadata: Metadata = { title: "Three cinematic directions", robots: { index: false, follow: false } };
export default function Page() {
  return <div className={styles.review}>
    <header><Link href="/">View refined Session Archive</Link><span>Landing page studies · For review</span></header>
    <h1>Three ways<br/>to see the evidence.</h1>
    <p className={styles.reviewIntro}>Original openings, one quantitative research product. Each study includes working motion and a complete scroll narrative. Session Archive is selected. Compare these original studies with the refined production landing page.</p>
    <div className={styles.studies}>
      <Link href="/design/cinematic/archive"><div className={styles.studyArt}><ArchiveArt/><strong>Market activity.<br/>In perspective.</strong></div><h2>Session archive <span>Open study</span></h2><p>A dark, engraved field of observations. The most atmospheric direction, with depth created entirely from data marks.</p></Link>
      <Link href="/design/cinematic/ratio"><div className={`${styles.studyArt} ${styles.ratioThumb}`}><strong>2.40<span>×</span></strong><small>One session. Twenty sessions of context.</small></div><h2>Relative scale <span>Open study</span></h2><p>Monumental, interactive typography. A volume ratio becomes the visual subject, then resolves into its evidence.</p></Link>
      <Link href="/design/cinematic/edition"><div className={`${styles.studyArt} ${styles.editionThumb}`}><small>QuantSignal / Research edition</small><strong>The daily<br/>deviation.</strong><div>Observed 120M <span>Baseline 50M</span></div></div><h2>Research edition <span>Open study</span></h2><p>A composed technical publication. Paper, measured type and a black measurement plate give the evidence physical presence.</p></Link>
    </div>
    <footer>Monochrome · Original programmatic artwork · Synthetic teaching observations<br/>The original prototypes remain available for comparison.</footer>
  </div>;
}

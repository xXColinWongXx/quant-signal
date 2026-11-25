import Link from "next/link";
import { DeviationRail, VolumeRail } from "./evidence-visuals";

export type BriefEvidence = {
  symbol: string;
  before: number | null;
  after: number | null;
  relativeVolume: number | null;
};

/** Shared display domains align references; they never determine qualification. */
export function BriefComparisons({ entries }: { entries: readonly BriefEvidence[] }) {
  const finite = (value: number | null): value is number => value !== null && Number.isFinite(value);
  const deviationBound = Math.max(3, ...entries.flatMap(entry => [entry.before, entry.after]).filter(finite).map(value => Math.ceil(Math.abs(value))));
  const volumeBound = Math.max(2, ...entries.map(entry => entry.relativeVolume).filter(finite).map(Math.ceil));
  return <section className="brief-comparisons" aria-label="Selected stocks against their own historical baselines">
    <header><h3>Against their own history</h3><p><span>○ Previous</span><span>◆ Current</span></p></header>
    <div className="comparison-columns" aria-hidden="true"><span /><div>Return deviation<span>−{deviationBound}σ — 0 — +{deviationBound}σ</span></div><div>Relative volume<span>0 — 1× average — {volumeBound}×</span></div></div>
    {entries.map(entry => <div className="comparison-row" key={entry.symbol}>
      <strong className="comparison-symbol">{entry.symbol}</strong>
      <div><Link className="comparison-mobile-label" href="/learn/glossary#returnZScore">Return deviation</Link><DeviationRail before={entry.before} after={entry.after} scale={deviationBound} labelled={false} showAxis={false} /></div>
      <div><Link className="comparison-mobile-label" href="/learn/glossary#relativeVolume">Relative volume</Link><VolumeRail value={entry.relativeVolume} scale={volumeBound} labelled={false} showAxis={false} /></div>
    </div>)}
    <footer><Link href="/learn/glossary#returnZScore">0 = each stock’s prior return mean</Link><Link href="/learn/glossary#relativeVolume">1× = its prior average volume</Link></footer>
  </section>;
}

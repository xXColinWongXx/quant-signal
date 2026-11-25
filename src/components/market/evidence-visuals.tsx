import Link from "next/link";
import type { PricePoint } from "@/lib/market-data/prices";
import { formatActivityValue as format } from "@/lib/unusual-activity/formatting";

const finite = (value: number | null | undefined): value is number => value !== null && value !== undefined && Number.isFinite(value);

/** Position encodes standardized distance, not probability or anomaly qualification. */
export function DeviationRail({ before, after, scale = 3, labelled = true, showAxis = true }: { before?: number | null; after?: number | null; scale?: number; labelled?: boolean; showAxis?: boolean }) {
  if (!finite(after)) return <p className="evidence-unavailable">Return deviation unavailable</p>;
  const bound = Math.max(Number.isFinite(scale) ? scale : 3, 3, Math.ceil(Math.abs(after)), finite(before) ? Math.ceil(Math.abs(before)) : 0);
  const x = (value: number) => 12 + ((value / bound + 1) / 2) * 216;
  return <div className="evidence-rail">
    <div className="evidence-heading">{labelled && <Link href="/learn/glossary#returnZScore">Return deviation</Link>}<strong className="numeric">{finite(before) ? `${format(before,"z-score")} → ` : ""}{format(after,"z-score")}</strong></div>
    <svg viewBox="0 0 240 30" preserveAspectRatio="none" role="img" aria-label={`Return z-score: previous ${format(before ?? null,"z-score")}; current ${format(after,"z-score")}. Scale minus ${bound} to plus ${bound} standard deviations, zero is each session's prior mean. Not a probability.`}>
      <line x1="12" x2="228" y1="16" y2="16" className="rail-track" />
      <line x1="120" x2="120" y1="5" y2="27" className="rail-reference" />
      {finite(before) && <><line x1={x(before)} x2={x(after)} y1="16" y2="16" className="rail-journey" /><circle cx={x(before)} cy="16" r="5" className="rail-previous" /></>}
      <path d={`M ${x(after)} 9 l 7 7 l -7 7 l -7 -7 Z`} className="rail-current" />

    </svg>
    {showAxis && <div className="rail-axis"><span>−{bound}σ</span><span>0 · prior mean</span><span>+{bound}σ</span></div>}
  </div>;
}

export function VolumeRail({ value, scale = 2, labelled = true, showAxis = true }: { value?: number | null; scale?: number; labelled?: boolean; showAxis?: boolean }) {
  if (!finite(value) || value < 0) return <p className="evidence-unavailable">Relative volume unavailable</p>;
  const max = Math.max(Number.isFinite(scale) ? scale : 2, 2, Math.ceil(value));
  const x = (n: number) => 12 + n / max * 216;
  return <div className="evidence-rail">
    <div className="evidence-heading">{labelled && <Link href="/learn/glossary#relativeVolume">Relative volume</Link>}<strong className="numeric">{format(value,"ratio")}</strong></div>
    <svg viewBox="0 0 240 30" preserveAspectRatio="none" role="img" aria-label={`Relative volume ${format(value,"ratio")}. Reference 1 times the prior 20-session average. Scale zero to ${max} times.`}>
      <rect x="12" y="8" width="216" height="14" className="rail-track-fill" />
      <rect x="12" y="8" width={216 * (value / max)} height="14" className="rail-current" />
      <line x1={x(1)} x2={x(1)} y1="3" y2="27" className="volume-reference-halo" /><line x1={x(1)} x2={x(1)} y1="3" y2="27" className="rail-reference" />

    </svg>
    {showAxis && <div className="rail-axis"><span>0</span><span>Reference: 1× prior avg</span><span>{max}×</span></div>}
  </div>;
}

export function PercentileRail({ value }: { value?: number | null }) {
  if (!finite(value) || value < 0 || value > 100) return <p className="evidence-unavailable">Volatility percentile unavailable</p>;
  return <div className="evidence-rail"><div className="evidence-heading"><Link href="/learn/glossary#volatilityPercentile">Volatility percentile</Link><strong className="numeric">{format(value,"percentile")}</strong></div>
    <svg viewBox="0 0 240 30" preserveAspectRatio="none" role="img" aria-label={`Historical volatility percentile ${format(value,"percentile")}; not a prediction.`}><line x1="12" x2="228" y1="16" y2="16" className="rail-track" /><circle cx={12 + value * 2.16} cy="16" r="6" className="rail-current" /></svg><div className="rail-axis"><span>0</span><span>Historical position</span><span>100</span></div>
  </div>;
}

/** Bounded history already loaded by the report; no smoothing or generated observations. */
export function BriefPricePreview({ history = [], symbol, previousSession, currency = "USD" }: { history?: PricePoint[]; symbol: string; previousSession: string | null; currency?: string }) {
  if (history.length < 2 || history.some(point => !finite(point.close) || !Number.isFinite(Date.parse(point.date)))) return <p className="evidence-unavailable">Price preview unavailable</p>;
  const values = history.map(point => point.close!);
  const low = Math.min(...values), high = Math.max(...values);
  const start = Date.parse(history[0].date), duration = Date.parse(history.at(-1)!.date) - start;
  if (duration <= 0) return <p className="evidence-unavailable">Price preview unavailable</p>;
  const coordinates = (point: PricePoint) => ({ x: 10 + (Date.parse(point.date) - start) / duration * 420, y: high === low ? 52 : 94 - (point.close! - low) / (high - low) * 84 });
  const last = history.at(-1)!;
  const previous = history.find(point => point.date === previousSession);
  const end = coordinates(last), prior = previous ? coordinates(previous) : null;
  const points = history.map(point => { const p = coordinates(point); return `${p.x},${p.y}`; }).join(" ");
  return <figure className="brief-price-preview">
    <svg viewBox="0 0 440 104" preserveAspectRatio="none" role="img" aria-label={`${symbol} daily closes from ${history[0].date} to ${last.date}. Previous comparison ${previous ? `${previous.date}: ${format(previous.close,"price",currency)}` : 'unavailable'}; latest ${format(last.close,"price",currency)}. Independent price scale.`}>
      {prior && <line x1="10" x2="430" y1={prior.y} y2={prior.y} className="preview-reference" />}
      <polyline points={points} fill="none" className="preview-line" vectorEffect="non-scaling-stroke" />
      {prior && <><circle cx={prior.x} cy={prior.y} r="4" className="rail-previous" /></>}
      <path d={`M ${end.x} ${end.y - 5} l 5 5 l -5 5 l -5 -5 Z`} className="rail-current" />
    </svg>
    <figcaption><span>{previous ? "1M price · line marks previous close" : "1M price · independent scale"}</span><span className="numeric">{previous ? `${format(previous.close,"price",currency)} → ` : ""}{format(last.close,"price",currency)}</span></figcaption>
  </figure>;
}

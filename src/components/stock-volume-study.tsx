import { volumeReference } from "@/lib/market-data/chart-view";
import type { CSSProperties } from "react";
import { sessionLabel } from "@/lib/session-label";

type Observation = { date: string; volume?: number | null };
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/**
 * The stock's own latest session against its 20 prior sessions, drawn from stored volumes.
 * The baseline uses the shared historical volume utility, including a genuine zero current volume.
 */
export function StockVolumeStudy({ history, relativeVolume }: { history: readonly Observation[]; relativeVolume: number | null }) {
  const window = history.slice(-21);
  if (window.length < 21) return <p className="volume-study-empty">Volume study unavailable · fewer than 21 stored sessions.</p>;
  const observed = window.at(-1)!;
  const volume = (point: Observation) => point.volume != null && Number.isFinite(point.volume) && point.volume >= 0 ? point.volume : null;
  const finite = window.map(volume).filter((value): value is number => value !== null && Number.isFinite(value));
  const observedVolume = volume(observed);
  const baseline = volumeReference(history, observed.date).value;
  const relativeVolumeLabel = relativeVolume === null ? "Unavailable" : `${relativeVolume.toFixed(2)}×`;
  const max = Math.max(1, ...finite, baseline ?? 0);
  const y = (value: number) => 180 - value / max * 170;
  return <figure className="volume-study">
    <svg viewBox="0 0 840 190" preserveAspectRatio="none" role="img" aria-label={`Stored volume for the analysis session, ${sessionLabel(observed.date)}, ${observedVolume === null ? "unavailable" : `${compact.format(observedVolume)} shares`}, against the 20 prior sessions${baseline === null ? "" : `; prior mean ${compact.format(baseline)} shares, relative volume ${relativeVolumeLabel}`}.`}>
      {window.map((point, i) => {
        const last = i === window.length - 1;
        const x = i * 40 + (last ? 16 : 6);
        const value = volume(point);
        return value === null || !Number.isFinite(value)
          ? <path key={point.date} d={`M${x + 4} 176h14`} stroke="currentColor" opacity=".5" className="volume-gap" vectorEffect="non-scaling-stroke"/>
          : <rect key={point.date} className={last ? "volume-observed" : "volume-prior"} style={{ "--i": i } as CSSProperties} x={x} y={y(value)} width={last ? 28 : 22} height={180 - y(value)} />;
      })}
      {baseline !== null && <path d={`M0 ${y(baseline)}H840`} className="volume-baseline" vectorEffect="non-scaling-stroke" />}
    </svg>
    <figcaption><span>20 prior sessions</span><span>{baseline === null ? "Volume baseline unavailable · no reference drawn" : <>Dashed line · prior 20-session mean {compact.format(baseline)} · relative volume {relativeVolumeLabel}</>}</span><span>{sessionLabel(observed.date)} · {observedVolume === null ? "Unavailable" : compact.format(observedVolume)}</span></figcaption>
  </figure>;
}

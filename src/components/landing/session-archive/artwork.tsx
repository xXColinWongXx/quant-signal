import { memo, type CSSProperties } from "react";
import { priorVolumes } from "../demo-data";
import styles from "./session-archive.module.css";

/** Same synthetic texture as the selected prototype, grouped into 60 paths rather than 2,700 nodes. */
export const ArchiveField = memo(function ArchiveField() {
  return <svg viewBox="0 0 1400 650" fill="none" aria-hidden="true" className={styles.fieldSvg}>
    {Array.from({ length: 30 }, (_, row) => {
      const paths = ["", ""];
      for (let column = 0; column < 90; column++) {
        const value = ((row * 31 + column * 17 + column * row * 3) % 37) / 37;
        paths[column > 64 && column < 68 ? 1 : 0] += `M${column * 17 - row * 3} ${row * (650 / 30) + 8}v${3 + value * 15}`;
      }
      return <g key={row} opacity={.22 + (row % 5) * .12}><path d={paths[0]} stroke="currentColor"/><path d={paths[1]} stroke="currentColor" strokeWidth="2.5"/></g>;
    })}
    <path d="M1092 0V650M1080 12h24M1080 638h24" stroke="currentColor" opacity=".7"/>
  </svg>;
});

export function VolumeStudy({ current, animated = false, reveal = false }: { current: number; animated?: boolean; reveal?: boolean }) {
  return <figure className={`${styles.volumeStudy} ${animated ? styles.animatedStudy : ""}`} data-reveal={reveal ? "bars" : undefined}>
    <svg viewBox="0 0 860 260" role="img" aria-label={`Synthetic volume: 20 prior sessions averaging 50 million shares, followed by an observed session of ${current} million shares.`}>
      {priorVolumes.map((volume, i) => <rect className={styles.baselineBar} key={i} style={{ "--i": i } as CSSProperties} x={i * 39 + 5} y={240 - volume * 1.7} width="22" height={volume * 1.7} fill="currentColor" opacity={.32 + (i % 3) * .12}/>)}
      <rect className={styles.observedBar} style={{ "--i": 22 } as CSSProperties} x="814" y={240 - current * 1.7} width="30" height={current * 1.7} fill="currentColor"/>
      <path d="M0 155H854" stroke="currentColor" strokeDasharray="3 5" opacity=".65"/>
    </svg>
    <figcaption><span>20 prior sessions · 50M mean</span><span>Observed · {current}M</span></figcaption>
  </figure>;
}

export function SessionStrip() {
  return <div className={styles.sessionStrip} aria-hidden="true" data-reveal="bars">{priorVolumes.map((v, i) => <i key={i} style={{ height: `${v}%`, "--i": i } as CSSProperties}/>)}<b style={{ "--i": 23 } as CSSProperties}/></div>;
}

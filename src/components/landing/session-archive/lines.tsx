import type { CSSProperties } from "react";
import styles from "./session-archive.module.css";

/** Splits a statement into masked lines. A trailing space keeps the accessible text readable. */
export function Lines({ lines }: { lines: string[] }) {
  return <>{lines.map((line, i) => <span key={line} className={styles.line} style={{ "--i": i } as CSSProperties}><span>{line}{i < lines.length - 1 ? " " : ""}</span></span>)}</>;
}

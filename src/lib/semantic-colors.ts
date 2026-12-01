/**
 * Semantic direction colours: functional data colours for price direction only, never brand accents.
 * `globals.css` mirrors these as --up-stage/--down-stage/--up-paper/--down-paper (a test keeps them in sync).
 * Rules: docs/DESIGN_LANGUAGE.md §3.1. Canvas charts cannot read CSS variables, so they import these.
 */
export const directionColors = {
  /** On the #111111 stage: 8.0:1 and 6.5:1 contrast. */
  stage: { up: "#78b69a", down: "#d48080" },
  /** On #f2f2ef paper: 5.4:1 and 5.6:1 contrast (above 4.9:1 on the hover shade). */
  paper: { up: "#2b6e50", down: "#a33f3c" },
  /** Paper volume bars carry direction quietly: the same hues at reduced opacity. */
  volume: { up: "rgba(43,110,80,.3)", down: "rgba(163,63,60,.3)", unknown: "#dcdcd8" },
} as const;

/** Class for a value whose sign is a price direction. Zero, null and non-finite values stay neutral. */
export function directionClass(value: number | null | undefined): "value-up" | "value-down" | "" {
  return value == null || !Number.isFinite(value) || value === 0 ? "" : value > 0 ? "value-up" : "value-down";
}

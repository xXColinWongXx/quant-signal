import type { ActivityRow } from "./query.ts";

export type ActivitySort = "returnZScore" | "volumeZScore" | "relativeVolume" | "volatility20d" | "return1d" | "return20d" | "symbol";
export const activitySortOptions: { value: ActivitySort; label: string }[] = [
  { value: "returnZScore", label: "Absolute return z-score · highest first" },
  { value: "return1d", label: "Absolute 1D return · highest first" },
  { value: "return20d", label: "20D return · highest first" },
  { value: "relativeVolume", label: "Relative volume · highest first" },
  { value: "volumeZScore", label: "Volume z-score · highest first" },
  { value: "volatility20d", label: "Realized volatility · highest first" },
  { value: "symbol", label: "Symbol · A to Z" },
];

function sortValue(row: ActivityRow, key: Exclude<ActivitySort, "symbol">): number | null {
  const value = key === "returnZScore" || key === "volumeZScore"
    ? row.anomalies.rules.find((rule) => rule.id === key)?.result.value ?? null
    : row.metrics[key].value;
  return value !== null && (key === "returnZScore" || key === "return1d") ? Math.abs(value) : value;
}

/** Rank by one named metric, never a blended score. Missing values last; ties alphabetical. */
export function sortActivity(rows: readonly ActivityRow[], key: ActivitySort = "returnZScore"): ActivityRow[] {
  return [...rows].sort((left, right) => {
    const alphabetical = left.symbol.localeCompare(right.symbol);
    if (key === "symbol") return alphabetical;
    const a = sortValue(left, key);
    const b = sortValue(right, key);
    if (a === null && b === null) return alphabetical;
    if (a === null) return 1;
    if (b === null) return -1;
    return b - a || alphabetical;
  });
}

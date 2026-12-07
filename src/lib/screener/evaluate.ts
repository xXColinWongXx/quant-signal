import type { ActivityRow } from "../unusual-activity/query.ts";
import type { AnomalyResult } from "../anomalies/types.ts";
import { numericFilters, smaFilters, type NumericKey, type SmaKey, type ScreenerState, type Operator, type SortKey } from "./filters.ts";

export function screenerMetric(row: ActivityRow, key: NumericKey): AnomalyResult {
  switch (key) {
    case "return1d": return row.metrics.return1d;
    case "return20d": return row.metrics.return20d;
    case "relVolume": return row.metrics.relativeVolume;
    case "volatility": return row.metrics.volatility20d;
    default: return row.anomalies.rules.find((rule) => rule.id === key)?.result ?? { value: null, reason: "insufficient_history" };
  }
}

/** Compare existing values only; stale/missing quotes cannot masquerade as below an SMA. */
export function smaComparison(row: ActivityRow, key: SmaKey): { value: boolean | null; reason: string | null } {
  const sma = key === "aboveSma20" ? row.metrics.sma20 : row.metrics.sma50;
  if (row.price === null || !Number.isFinite(row.price) || row.price <= 0) return { value: null, reason: "A valid price is unavailable." };
  if (sma.value === null || !Number.isFinite(sma.value)) return { value: null, reason: "The required moving average is unavailable." };
  if (row.priceAsOf === null || row.priceAsOf !== row.metrics.asOf) return { value: null, reason: "Price and moving average dates do not match." };
  return { value: row.price > sma.value, reason: null };
}

export function compare(value: number, threshold: number, operator: Operator): boolean {
  switch (operator) {
    case "gt": return value > threshold;
    case "gte": return value >= threshold;
    case "lt": return value < threshold;
    case "lte": return value <= threshold;
  }
}
export type Evaluation = { status: "match" | "no_match" | "unavailable" | "failed"; missing: string[] };
export type ScreeningValues = { symbol: string; failed: boolean; asOf: string | null; numeric: Record<NumericKey, number | null>; sma: Record<SmaKey, boolean | null> };
/** Minimal transport model: derived values only; no history, rule metadata or provider state. */
export function screeningValues(row: ActivityRow): ScreeningValues {
  return {symbol:row.symbol,failed:row.failed,asOf:row.metrics.asOf,
    numeric:Object.fromEntries(numericFilters.map(({key})=>{const value=screenerMetric(row,key).value;return [key,value!==null && Number.isFinite(value)?value:null];})) as ScreeningValues["numeric"],
    sma:{aboveSma20:smaComparison(row,"aboveSma20").value,aboveSma50:smaComparison(row,"aboveSma50").value}};
}
export function evaluateStock(row: ActivityRow, state: ScreenerState): Evaluation {
  return evaluateValues(screeningValues(row),state);
}
/** Canonical AND evaluation shared by applied server results and local draft exploration. */
export function evaluateValues(row: ScreeningValues, state: ScreenerState): Evaluation {
  if (row.failed) return { status: "failed", missing: [] };
  if (state.date && row.asOf !== state.date) return {status:"unavailable",missing:["Observation on the selected session"]};
  const missing: string[] = [];
  let matches = true;
  for (const definition of numericFilters) {
    const filter = state.numeric[definition.key];
    if (!filter) continue;
    const value = row.numeric[definition.key];
    if (value === null || !Number.isFinite(value)) missing.push(definition.label);
    else if (!compare(value, definition.percent ? filter.value / 100 : filter.value, filter.operator)) matches = false;
  }
  for (const key of smaFilters) {
    if (state.sma[key] === undefined) continue;
    const value = row.sma[key];
    if (value === null) missing.push(key === "aboveSma20" ? "Price vs. SMA20" : "Price vs. SMA50");
    else if (value !== state.sma[key]) matches = false;
  }
  // Incomplete evaluation takes precedence, even if another condition already failed.
  return { status: missing.length ? "unavailable" : matches ? "match" : "no_match", missing };
}

function sortValue(row: ActivityRow, key: Exclude<SortKey, "symbol">): number | null {
  if (key === "price") return row.price;
  if (key === "aboveSma20" || key === "aboveSma50") {
    const value = smaComparison(row, key).value;
    return value === null ? null : Number(value);
  }
  return screenerMetric(row, key).value;
}
export function sortScreenerRows(rows: readonly ActivityRow[], state: ScreenerState): ActivityRow[] {
  const sign = state.direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const tie = a.symbol.localeCompare(b.symbol);
    if (state.sort === "symbol") return sign * tie;
    const av = sortValue(a, state.sort), bv = sortValue(b, state.sort);
    const left = av !== null && Number.isFinite(av) ? av : null;
    const right = bv !== null && Number.isFinite(bv) ? bv : null;
    if (left === null && right === null) return tie;
    if (left === null) return 1;
    if (right === null) return -1;
    return sign * (left - right) || tie;
  });
}
export function screenRows(rows: readonly ActivityRow[], state: ScreenerState) {
  const evaluations = rows.map((row) => ({ row, ...evaluateStock(row, state) }));
  return {
    matches: sortScreenerRows(evaluations.filter((item) => item.status === "match").map((item) => item.row), state),
    excluded: evaluations.filter((item) => item.status !== "match"),
    counts: {
      total: rows.length,
      nonMatching: evaluations.filter((item) => item.status === "no_match").length,
      unavailable: evaluations.filter((item) => item.status === "unavailable").length,
      failed: evaluations.filter((item) => item.status === "failed").length,
    },
  };
}

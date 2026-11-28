import type { ActivityRow } from "./query.ts";

/** Descriptive counts of existing returns, restricted to the latest analysis session. */
export function universeBreadth(rows: readonly ActivityRow[]) {
  const session = rows.filter(row => !row.failed).map(row => row.metrics.asOf).filter((date): date is string => !!date).sort().at(-1) ?? null;
  let advancing = 0, declining = 0, unchanged = 0, unavailable = 0;
  for (const row of rows) {
    const value = row.metrics.return1d.value;
    if (row.failed || !session || row.metrics.asOf !== session || value === null || !Number.isFinite(value)) unavailable++;
    else if (value > 0) advancing++;
    else if (value < 0) declining++;
    else unchanged++;
  }
  return { session, advancing, declining, unchanged, unavailable };
}

/** Latest-session 1D returns with the same eligibility as `universeBreadth`, ordered for display. Descriptive only. */
export function sessionReturns(rows: readonly ActivityRow[]) {
  const { session } = universeBreadth(rows);
  return rows
    .filter(row => !row.failed && !!session && row.metrics.asOf === session && row.metrics.return1d.value !== null && Number.isFinite(row.metrics.return1d.value))
    .map(row => ({ symbol: row.symbol, value: row.metrics.return1d.value as number, flagged: row.anomalies.status === "flagged" }))
    .sort((a, b) => a.value - b.value || a.symbol.localeCompare(b.symbol));
}

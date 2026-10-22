import type { ActivityRow } from "./query.ts";
import type { ActivityFormat } from "./formatting.ts";

const definitions = [
  { title: "Top daily gainers", key: "return1d", direction: 1, sign: 1, format: "return" },
  { title: "Largest daily declines", key: "return1d", direction: -1, sign: -1, format: "return" },
  { title: "Highest relative volume", key: "relativeVolume", direction: 1, sign: 0, format: "ratio" },
  { title: "Highest realized volatility", key: "volatility20d", direction: 1, sign: 0, format: "volatility" },
  { title: "Strongest 20-session momentum", key: "return20d", direction: 1, sign: 0, format: "return" },
] as const;

/** Rank existing outputs on a shared session; rankings never classify anomalies. */
export function marketLeaders(rows: readonly ActivityRow[]) {
  const asOf = rows.filter((row) => !row.failed).map((row) => row.metrics.asOf).filter((date): date is string => !!date).sort().at(-1) ?? null;
  const eligible = rows.filter((row) => !row.failed && asOf !== null && row.metrics.asOf === asOf);
  const groups = definitions.map(({ title, key, direction, sign, format }) => ({
    title, format: format as ActivityFormat,
    rows: eligible.filter((row) => {
      const value = row.metrics[key].value;
      return value !== null && Number.isFinite(value) && (sign === 0 || value * sign > 0);
    }).sort((a, b) => direction * (b.metrics[key].value! - a.metrics[key].value!) || a.symbol.localeCompare(b.symbol)).slice(0, 3)
      .map((row) => ({ row, value: row.metrics[key].value! })),
  }));
  return { asOf, eligible: eligible.length, groups };
}

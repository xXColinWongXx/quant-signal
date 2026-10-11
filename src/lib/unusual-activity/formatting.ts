import type { AnomalyResult } from "../anomalies/types.ts";

export type ActivityFormat = "price" | "return" | "volatility" | "ratio" | "z-score" | "percentile";
const percent = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signedPercent = new Intl.NumberFormat("en-US", { style: "percent", signDisplay: "exceptZero", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Presentation only. Sorting and qualification always use unrounded engine values. */
export function formatActivityValue(value: number | null, format: ActivityFormat, currency = "USD"): string {
  if (value === null || !Number.isFinite(value)) return "Unavailable";
  switch (format) {
    case "price": return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
    case "return": return signedPercent.format(value);
    case "volatility": return percent.format(value);
    case "ratio": return `${value.toFixed(2)}x`;
    case "z-score": return `${value.toFixed(2)}σ`;
    case "percentile": return `${value.toFixed(2)} / 100`;
  }
}

const unavailableMessages: Record<NonNullable<AnomalyResult["reason"]>, string> = {
  insufficient_history: "Not enough observations for the full window.",
  invalid_date: "History contains an invalid date.",
  duplicate_date: "History contains duplicate dates.",
  missing_evaluation_date: "No observation exists on the evaluation date.",
  missing_close: "A required closing price is missing.",
  invalid_close: "A required closing price is invalid.",
  missing_volume: "Required volume observations were not supplied.",
  invalid_volume: "A required volume value is invalid.",
  zero_volume_baseline: "The prior average volume is zero.",
  zero_standard_deviation: "The baseline has no variation, so its z-score is undefined.",
  non_finite_result: "The calculation exceeds supported numeric limits.",
};
export function unavailableMessage(reason: AnomalyResult["reason"]): string {
  return reason === null ? "" : unavailableMessages[reason];
}

import { mean } from "./history.ts";

/** Sample deviation; scaling avoids overflowing the sum of squares. */
export function sampleDeviation(values: readonly number[]): number {
  if (values.length < 2 || values.some((value) => !Number.isFinite(value))) return NaN;
  const scale = values.reduce((largest, value) => Math.max(largest, Math.abs(value)), 0);
  if (scale === 0) return 0;
  const scaled = values.map((value) => value / scale);
  const average = mean(scaled);
  return Math.sqrt(scaled.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1)) * scale;
}

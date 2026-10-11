import type { UnavailableReason } from "../metrics/types.ts";
export type AnomalyResult = { value: number; reason: null } | { value: null; reason: UnavailableReason | "zero_standard_deviation" };

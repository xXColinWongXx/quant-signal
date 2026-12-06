import { isSessionDate } from "../market-data/sessions.ts";
export const numericFilters = [
  { key: "return1d", label: "1D return (%)", percent: true },
  { key: "return20d", label: "20D return (%)", percent: true },
  { key: "relVolume", label: "Relative volume (x)", percent: false },
  { key: "volatility", label: "20D annualized volatility (%)", percent: true },
  { key: "returnZScore", label: "Return z-score (signed)", percent: false },
  { key: "volumeZScore", label: "Volume z-score (signed)", percent: false },
] as const;
export const operators = ["gte", "gt", "lte", "lt"] as const;
export type Operator = typeof operators[number];
export type NumericKey = typeof numericFilters[number]["key"];
export const smaFilters = ["aboveSma20", "aboveSma50"] as const;
export type SmaKey = typeof smaFilters[number];
export const sortKeys = ["symbol", "price", ...numericFilters.map((item) => item.key), ...smaFilters] as const;
export type SortKey = typeof sortKeys[number];
export type ScreenerState = {
  numeric: Partial<Record<NumericKey, { value: number; operator: Operator }>>;
  sma: Partial<Record<SmaKey, boolean>>;
  sort: SortKey;
  direction: "asc" | "desc";
  date?: string;
};
export type QueryParams = Record<string, string | string[] | undefined>;
export type ParsedFilters = { state: ScreenerState; errors: string[] };

export function parseScreenerQuery(params: QueryParams): ParsedFilters {
  const state: ScreenerState = { numeric: {}, sma: {}, sort: "symbol", direction: "asc" };
  const errors: string[] = [];
  const read = (key: string): string => {
    const value = params[key];
    if (Array.isArray(value)) { errors.push(`Use ${key} only once.`); return ""; }
    return value?.trim() ?? "";
  };
  for (const filter of numericFilters) {
    const raw = read(filter.key);
    const op = read(`${filter.key}Op`) || "gte";
    if (!operators.includes(op as Operator)) errors.push(`Choose a valid operator for ${filter.label}.`);
    if (!raw) continue;
    const value = Number(raw);
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) || !Number.isFinite(value)) {
      errors.push(`Enter a finite number for ${filter.label}.`);
    } else if ((filter.key === "relVolume" || filter.key === "volatility") && value < 0) {
      errors.push(`${filter.label} cannot use a negative threshold.`);
    } else if (operators.includes(op as Operator)) {
      state.numeric[filter.key] = { value, operator: op as Operator };
    }
  }
  for (const key of smaFilters) {
    const value = read(key);
    if (value === "true" || value === "false") state.sma[key] = value === "true";
    else if (value) errors.push(`${key} must be true or false.`);
  }
  const sort = read("sort");
  if (sort && !sortKeys.includes(sort as SortKey)) errors.push("Choose a valid sort column.");
  else if (sort) state.sort = sort as SortKey;
  const direction = read("direction");
  if (direction === "asc" || direction === "desc") state.direction = direction;
  else if (direction) errors.push("Sort direction must be asc or desc.");
  const date = read("date");
  if (date) { if (isSessionDate(date)) state.date = date; else errors.push("Choose a valid session date (YYYY-MM-DD)."); }
  const known = new Set<string>([...numericFilters.flatMap((filter) => [filter.key, `${filter.key}Op`]), ...smaFilters, "sort", "direction", "date"]);
  if (Object.keys(params).some((key) => !known.has(key))) errors.push("The URL contains an unsupported screener parameter. Remove it or reset the screen.");
  return { state, errors };
}

/** URL thresholds stay in display units: 10 means 10%, not a decimal return of 10. */
export function screenerUrl(state: ScreenerState): string {
  const params = new URLSearchParams();
  for (const { key } of numericFilters) {
    const filter = state.numeric[key];
    if (filter) {
      params.set(key, String(filter.value));
      if (filter.operator !== "gte") params.set(`${key}Op`, filter.operator);
    }
  }
  for (const key of smaFilters) if (state.sma[key] !== undefined) params.set(key, String(state.sma[key]));
  if (state.sort !== "symbol") params.set("sort", state.sort);
  if (state.direction !== "asc") params.set("direction", state.direction);
  if (state.date) params.set("date", state.date);
  return `/screener${params.size ? `?${params}` : ""}`;
}

import { numericFilters, smaFilters, type ScreenerState } from "@/lib/screener/filters";
const signs = { gt: ">", gte: "≥", lt: "<", lte: "≤" };
export function AppliedFilters({ state }: { state: ScreenerState }) {
  const labels: string[] = [];
  for (const definition of numericFilters) {
    const filter = state.numeric[definition.key];
    if (filter) labels.push(`${definition.label} ${signs[filter.operator]} ${filter.value}`);
  }
  for (const key of smaFilters) if (state.sma[key] !== undefined) labels.push(`Price ${state.sma[key] ? "above" : "at or below"} ${key === "aboveSma20" ? "SMA20" : "SMA50"}`);
  return <section aria-label="Applied filters" className="applied-screen"><p className="eyebrow">Applied conditions · all must match</p>{labels.length ? <ul className="mt-2 flex flex-wrap gap-2">{labels.map(label => <li key={label} className="applied-filter">{label}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">All supported securities · no active filters</p>}</section>;
}

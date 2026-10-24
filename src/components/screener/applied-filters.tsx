import { numericFilters, smaFilters, type ScreenerState } from "@/lib/screener/filters";
const signs = { gt: ">", gte: "≥", lt: "<", lte: "≤" };
export function AppliedFilters({ state }: { state: ScreenerState }) {
  const labels: string[] = [];
  for (const definition of numericFilters) {
    const filter = state.numeric[definition.key];
    if (filter) labels.push(`${definition.label} ${signs[filter.operator]} ${filter.value}`);
  }
  for (const key of smaFilters) if (state.sma[key] !== undefined) labels.push(`Price ${state.sma[key] ? "above" : "at or below"} ${key === "aboveSma20" ? "SMA20" : "SMA50"}`);
  return <section aria-label="Applied filters" className="border-b border-slate-200 pb-3"><p className="eyebrow">Applied screen · all conditions must match</p>{labels.length ? <ul className="mt-2 flex flex-wrap gap-2">{labels.map(label => <li key={label} className="rounded border border-teal-200 bg-teal-50 px-2 py-1 text-xs font-medium text-teal-900">{label}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">All supported securities · no active filters</p>}</section>;
}

import { FilterGroups } from "./filter-groups";
import { ColumnHelp } from "@/components/education/metric-help";
import { numericFilters, operators, smaFilters, type QueryParams, type ScreenerState } from "@/lib/screener/filters";

const operatorLabels = { gte: "At least (≥)", gt: "Greater than (>)", lte: "At most (≤)", lt: "Less than (<)" };
const control = "w-full min-w-0 min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";

export function ScreenerFilterForm({ params, state, errors }: { params: QueryParams; state: ScreenerState; errors: string[] }) {
  const raw = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  return <section aria-labelledby="screener-filters-heading" className="panel research-controls p-4">
    <details open={errors.length > 0 || (Object.keys(state.numeric).length === 0 && Object.keys(state.sma).length === 0)}><summary className="cursor-pointer"><h2 id="screener-filters-heading" className="inline text-sm font-semibold">Research conditions <span className="ml-2 text-xs font-normal text-slate-500">Edit / collapse</span></h2></summary>
    <p className="mt-2 text-sm text-slate-600">All conditions must match. Enter 10 for 10%; leave blank for any value.</p>
    <form key={JSON.stringify(params)} action="/screener" method="get" className="mt-4 space-y-3">
      <input type="hidden" name="sort" value={state.sort} />
      <input type="hidden" name="direction" value={state.direction} />
      <FilterGroups groups={[
        ...[{ title: "Performance", keys: ["return1d", "return20d"] }, { title: "Activity & variability", keys: ["relVolume", "volatility", "returnZScore", "volumeZScore"] }].map(group=>({label:group.title,count:Object.keys(state.numeric).filter(key=>group.keys.includes(key)).length,content:<div className="filter-fields">{numericFilters.filter(filter => group.keys.includes(filter.key)).map((filter) => <fieldset key={filter.key} className="min-w-0">
          <legend className="mb-2 text-sm font-medium">{filter.label}</legend><ColumnHelp metric={filter.key} />
          <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2 sm:grid-cols-2">
            <select name={`${filter.key}Op`} aria-label={`${filter.label} comparison`} defaultValue={raw(`${filter.key}Op`) || "gte"} className={control}>
              {operators.map((operator) => <option key={operator} value={operator}>{operatorLabels[operator]}</option>)}
            </select>
            <input name={filter.key} aria-label={`${filter.label} threshold`} type="number" inputMode={filter.key === "relVolume" || filter.key === "volatility" ? "decimal" : undefined} step="any" min={filter.key === "relVolume" || filter.key === "volatility" ? 0 : undefined} defaultValue={raw(filter.key)} placeholder="Any" className={control} />
          </div>
        </fieldset>)}</div>})),
        {label:"Trend",count:Object.keys(state.sma).length,content:<div className="filter-fields">{smaFilters.map((key) => <div key={key}><ColumnHelp metric={key} /><label className="grid gap-2 text-sm font-medium">{key === "aboveSma20" ? "Price vs. SMA20" : "Price vs. SMA50"}
          <select name={key} defaultValue={raw(key)} className={control}>
            <option value="">Any</option><option value="true">Above</option><option value="false">At or below</option>
          </select>
        </label></div>)}</div>},
      ]}/>
      <details className="text-xs text-slate-500"><summary>Evaluation notes</summary><p>A missing metric cannot pass an active filter. SMA comparisons require price and moving average data from the same date. Apply edits before sorting; the table uses the applied URL filters.</p></details>
      {errors.length > 0 && <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800"><p className="font-semibold">Correct the filters before viewing results.</p><ul className="mt-2 list-disc pl-5">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul></div>}
      <div className="flex flex-wrap items-center gap-3 sm:gap-5">
        <button className="min-h-11 rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900">Apply filters</button>
        {/* A full navigation also clears unsubmitted edits when already on the bare URL. */}
        <a href="/screener" className="inline-flex min-h-11 items-center rounded px-2 text-sm font-medium text-teal-800 underline">Reset all</a>
      </div>
    </form></details>
  </section>;
}

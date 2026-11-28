import { FilterGroups } from "./filter-groups";
import { ColumnHelp } from "@/components/education/metric-help";
import { numericFilters, operators, smaFilters, type QueryParams, type ScreenerState } from "@/lib/screener/filters";

const operatorLabels = { gte: "At least (≥)", gt: "Greater than (>)", lte: "At most (≤)", lt: "Less than (<)" };
const control = "condition-control min-h-11";

export function ScreenerFilterForm({ params, state, errors }: { params: QueryParams; state: ScreenerState; errors: string[] }) {
  const raw = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  return <section aria-labelledby="screener-filters-heading" className="research-controls">
    <details open={errors.length > 0 || (Object.keys(state.numeric).length === 0 && Object.keys(state.sma).length === 0)}><summary><h2 id="screener-filters-heading">Research conditions</h2><span className="conditions-toggle">Edit / collapse</span></summary>
    <p className="conditions-note">All conditions must match. Enter 10 for 10%; leave blank for any value.</p>
    <form key={JSON.stringify(params)} action="/screener" method="get" className="conditions-form">
      <input type="hidden" name="sort" value={state.sort} />
      <input type="hidden" name="direction" value={state.direction} />
      <FilterGroups groups={[
        ...[{ title: "Performance", keys: ["return1d", "return20d"] }, { title: "Activity & variability", keys: ["relVolume", "volatility", "returnZScore", "volumeZScore"] }].map(group=>({label:group.title,count:Object.keys(state.numeric).filter(key=>group.keys.includes(key)).length,content:<div className="filter-fields">{numericFilters.filter(filter => group.keys.includes(filter.key)).map((filter) => <fieldset key={filter.key} className="condition-row">
          <legend>{filter.label}</legend><ColumnHelp metric={filter.key} />
          <div className="condition-inputs">
            <select name={`${filter.key}Op`} aria-label={`${filter.label} comparison`} defaultValue={raw(`${filter.key}Op`) || "gte"} className={control}>
              {operators.map((operator) => <option key={operator} value={operator}>{operatorLabels[operator]}</option>)}
            </select>
            <input name={filter.key} aria-label={`${filter.label} threshold`} type="number" inputMode={filter.key === "relVolume" || filter.key === "volatility" ? "decimal" : undefined} step="any" min={filter.key === "relVolume" || filter.key === "volatility" ? 0 : undefined} defaultValue={raw(filter.key)} placeholder="Any" className={control} />
          </div>
        </fieldset>)}</div>})),
        {label:"Trend",count:Object.keys(state.sma).length,content:<div className="filter-fields">{smaFilters.map((key) => <div key={key} className="condition-row"><ColumnHelp metric={key} /><label className="condition-label">{key === "aboveSma20" ? "Price vs. SMA20" : "Price vs. SMA50"}
          <select name={key} defaultValue={raw(key)} className={control}>
            <option value="">Any</option><option value="true">Above</option><option value="false">At or below</option>
          </select>
        </label></div>)}</div>},
      ]}/>
      <details className="conditions-notes"><summary>Evaluation notes</summary><p>A missing metric cannot pass an active filter. SMA comparisons require price and moving average data from the same date. Apply edits before sorting; the table uses the applied URL filters.</p></details>
      {errors.length > 0 && <div role="alert" className="conditions-error"><p>Correct the filters before viewing results.</p><ul>{errors.map((error, index) => <li key={index}>{error}</li>)}</ul></div>}
      <div className="conditions-actions">
        <button className="primary-action">Apply filters</button>
        {/* A full navigation also clears unsubmitted edits when already on the bare URL. */}
        <a href="/screener" className="conditions-reset min-h-11">Reset all</a>
      </div>
    </form></details>
  </section>;
}

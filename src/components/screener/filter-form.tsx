"use client";
import { useState } from "react";
import { ThresholdContext } from "./threshold-context";
import type { ScreeningValues } from "@/lib/screener/evaluate";
import { researchPresets } from "@/lib/screener/exploration";
import { FilterGroups } from "./filter-groups";
import { ColumnHelp } from "@/components/education/metric-help";
import { numericFilters, operators, smaFilters, parseScreenerQuery, screenerUrl, type NumericKey, type QueryParams, type ScreenerState } from "@/lib/screener/filters";

const operatorLabels = { gte: "At least (≥)", gt: "Greater than (>)", lte: "At most (≤)", lt: "Less than (<)" };
const control = "condition-control min-h-11";

export function ScreenerFilterForm({ params, state, errors, observations=[] }: { params: QueryParams; state: ScreenerState; errors: string[]; observations?: ScreeningValues[] }) {
  const [draft,setDraft]=useState<QueryParams>(params);
  const [dirty,setDirty]=useState(false);
  const [badInputs,setBadInputs]=useState<Record<string,boolean>>({});
  const [metric,setMetric]=useState<NumericKey>((Object.keys(state.numeric)[0] as NumericKey)??"relVolume");
  const parsed=parseScreenerQuery(draft);
  const change=(name:string,value:string)=>{setDraft(previous=>({...previous,[name]:value}));setDirty(true);};
  const raw = (key: string) => {
    const value = draft[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  return <section aria-labelledby="screener-filters-heading" className="research-controls">
    <details id="screener-editor" open={errors.length > 0 || (Object.keys(state.numeric).length === 0 && Object.keys(state.sma).length === 0)}><summary><h2 id="screener-filters-heading">Research conditions</h2><span className="conditions-toggle">Edit / collapse</span></summary>
    <p className="conditions-note">All conditions must match. Enter 10 for 10%; leave blank for any value.</p>
    <form action="/screener#screener-results-heading" method="get" className="conditions-form" onFocusCapture={event=>{const input=event.target;if(!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement))return;const key=input.name?.replace(/Op$/," ").trim();if(numericFilters.some(item=>item.key===key))setMetric(key as NumericKey);}}>
      {state.date && <input type="hidden" name="date" value={state.date}/>}
      <details className="screen-presets"><summary>Start from an editable research preset</summary><p>These replace the draft conditions. Review and edit the exact values, then apply. Descriptive screens, not investment strategies.</p><div>{researchPresets.map(preset=><button key={preset.label} type="button" onClick={()=>{setDraft({...preset.params,sort:state.sort,direction:state.direction,...(state.date?{date:state.date}:{})});setDirty(true);setBadInputs({});setMetric(Object.keys(preset.params)[0] as NumericKey);}}><strong>{preset.label}</strong><span>{preset.description}</span></button>)}</div></details>
      <input type="hidden" name="sort" value={state.sort} />
      <input type="hidden" name="direction" value={state.direction} />
      <FilterGroups groups={[
        ...[{ title: "Performance", keys: ["return1d", "return20d"] }, { title: "Activity & variability", keys: ["relVolume", "volatility", "returnZScore", "volumeZScore"] }].map(group=>({label:group.title,count:Object.keys(parsed.state.numeric).filter(key=>group.keys.includes(key)).length,content:<div className="filter-fields">{numericFilters.filter(filter => group.keys.includes(filter.key)).map((filter) => <fieldset key={filter.key} className="condition-row">
          <legend>{filter.label}</legend><ColumnHelp metric={filter.key} />
          <div className="condition-inputs">
            <select name={`${filter.key}Op`} aria-label={`${filter.label} comparison`} value={raw(`${filter.key}Op`) || "gte"} className={control} onChange={event=>change(`${filter.key}Op`,event.target.value)}>
              {operators.map((operator) => <option key={operator} value={operator}>{operatorLabels[operator]}</option>)}
            </select>
            <input name={filter.key} aria-label={`${filter.label} threshold`} type="number" inputMode={filter.key === "relVolume" || filter.key === "volatility" ? "decimal" : undefined} step="any" min={filter.key === "relVolume" || filter.key === "volatility" ? 0 : undefined} value={raw(filter.key)} placeholder="Any" className={control} onChange={event=>{setBadInputs(previous=>({...previous,[filter.key]:event.target.validity.badInput}));change(filter.key,event.target.value);}} />
          </div>
        </fieldset>)}</div>})),
        {label:"Trend",count:Object.keys(parsed.state.sma).length,content:<div className="filter-fields">{smaFilters.map((key) => <div key={key} className="condition-row"><ColumnHelp metric={key} /><label className="condition-label">{key === "aboveSma20" ? "Price vs. SMA20" : "Price vs. SMA50"}
          <select name={key} value={raw(key)} className={control} onChange={event=>change(key,event.target.value)}>
            <option value="">Any</option><option value="true">Above</option><option value="false">At or below</option>
          </select>
        </label></div>)}</div>},
      ]}/>
      {observations.length>0 && <ThresholdContext rows={observations} state={parsed.state} metric={metric} onMetric={setMetric} onThreshold={value=>change(metric,value)} invalid={parsed.errors.length>0||Object.values(badInputs).some(Boolean)} dirty={dirty}/>}
      <details className="conditions-notes"><summary>Evaluation notes</summary><p>A missing metric cannot pass an active filter. SMA comparisons require price and moving average data from the same date. Apply edits before sorting; the table uses the applied URL filters.</p></details>
      {(dirty?parsed.errors:errors).length > 0 && <div role="alert" className="conditions-error"><p>Correct the filters before viewing results.</p><ul>{(dirty?parsed.errors:errors).map((error, index) => <li key={index}>{error}</li>)}</ul></div>}
      <div className="conditions-actions">
        <button className="primary-action">Apply filters</button>
        {/* A full navigation also clears unsubmitted edits when already on the bare URL. */}
        <a href={screenerUrl({...state,numeric:{},sma:{},sort:"symbol",direction:"asc"})} className="conditions-reset min-h-11">Reset all</a>
      </div>
    </form></details>
  </section>;
}

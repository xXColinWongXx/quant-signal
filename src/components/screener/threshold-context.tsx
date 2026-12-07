"use client";
import { numericFilters, type NumericKey, type ScreenerState } from "@/lib/screener/filters";
import { metricDistribution, screeningCounts, operatorSigns } from "@/lib/screener/exploration";
import type { ScreeningValues } from "@/lib/screener/evaluate";

export function ThresholdContext({rows,state,metric,onMetric,onThreshold,invalid,dirty}:{rows:ScreeningValues[];state:ScreenerState;metric:NumericKey;onMetric:(key:NumericKey)=>void;onThreshold:(value:string)=>void;invalid:boolean;dirty:boolean}) {
 const definition=numericFilters.find(item=>item.key===metric)!;
 const distribution=metricDistribution(rows,metric,state),filter=state.numeric[metric];
 const counts=screeningCounts(rows,state);
 const minimum=Math.min(distribution.low,filter?.value??distribution.low),maximum=Math.max(distribution.high,filter?.value??distribution.high);
 const pad=maximum===minimum?Math.max(1,Math.abs(minimum)*.05):0;
 const lo=minimum-pad,hi=maximum+pad;
 const x=(value:number)=>36+(value-lo)/(hi-lo)*628;
 const unit=definition.percent?"%":metric==="relVolume"?"×":"σ";
 const label=(value:number)=>`${value.toLocaleString('en-US',{maximumFractionDigits:2})}${unit}`;
 const sliderMin=distribution.low,sliderMax=distribution.high;
 return <section className="threshold-context" aria-label="Threshold exploration">
  <div className="threshold-heading"><h3>Where does the threshold sit?</h3><label>Explore metric <select value={metric} onChange={event=>onMetric(event.target.value as NumericKey)}>{numericFilters.map(item=><option key={item.key} value={item.key}>{item.label}</option>)}</select></label></div>
  <p>Across the entire tracked universe, before filters · {state.date?`as of ${state.date}`:"latest available stored observation for each stock"}. This is a cross-sectional comparison, not a stock’s historical distribution.</p>
  {invalid?<p role="status">Correct invalid conditions before previewing matches.</p>:<p className="draft-count" aria-live="polite"><strong>{counts.match} of {rows.length}</strong> match every {dirty?"draft":"applied"} condition · {counts.no_match} do not match · {counts.unavailable} unavailable · {counts.failed} failed.{dirty?" Apply filters to update the results and URL.":" Adjust a threshold to preview changes locally."}</p>}
  <p>{distribution.points.length} available values · {distribution.missing} unavailable · {distribution.failed} failed. {filter?`${operatorSigns[filter.operator]} ${label(filter.value)} selected.`:"No threshold set for this metric."}</p>
  {distribution.points.length ? <>
   <figure><svg viewBox="0 0 700 150" role="img" aria-label={`${definition.label}: ${distribution.points.length} observed values from ${label(distribution.low)} to ${label(distribution.high)}.${filter?` Threshold ${operatorSigns[filter.operator]} ${label(filter.value)}.`:" No threshold."} Exact values are in the distribution table.`}>
    <line x1="36" x2="664" y1="105" y2="105" className="threshold-axis"/>
    {distribution.points.map((point,i)=><circle key={point.symbol} cx={x(point.value)} cy={32+(i%4)*16} r="4" data-matches={!invalid&&point.matches} className="threshold-dot"><title>{`${point.symbol}: ${label(point.value)}${invalid?"":point.matches?" · matches all conditions":" · does not match all conditions"}`}</title></circle>)}
    {!invalid&&filter&&<><line x1={x(filter.value)} x2={x(filter.value)} y1="18" y2="112" className="threshold-line"/><text x={Math.min(620,Math.max(80,x(filter.value)))} y="12" textAnchor="middle">Threshold {label(filter.value)}</text></>}
    <text x="36" y="137">{label(lo)}</text><text x="664" y="137" textAnchor="end">{label(hi)}</text>
   </svg><figcaption>One mark per available stock. Filled marks satisfy every condition; hollow marks do not qualify or lack another required metric. Vertical spacing only separates marks. The dashed line is your threshold; outliers stay in view.</figcaption></figure>
   <label className="threshold-slider">Explore threshold · {unit}<input type="range" aria-label={`${definition.label} threshold slider`} min={sliderMin} max={sliderMax} step="any" value={Math.min(sliderMax,Math.max(sliderMin,filter?.value??sliderMin))} disabled={invalid || sliderMin===sliderMax} onChange={event=>onThreshold(event.target.value)} /></label>
   <p>{sliderMin===sliderMax?"All available values are equal; use the precise numeric input to set a threshold.":"The slider spans observed values. Precise inputs above accept thresholds outside that range."}</p>
   <details><summary>Inspect distribution values</summary><div className="threshold-values" tabIndex={0}><table className="data-table"><caption>{definition.label} · before filtering</caption><thead><tr><th>Security</th><th>Observed value</th><th>All-condition status</th></tr></thead><tbody>{distribution.points.map(point=><tr key={point.symbol}><th scope="row">{point.symbol}</th><td>{label(point.value)}</td><td>{invalid?"Invalid draft":point.matches?"Matches":"Does not qualify"}</td></tr>)}</tbody></table></div></details>
  </>:<p>No evaluable values for this metric. Missing data is not shown as zero.</p>}
 </section>;
}

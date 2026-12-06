import { defaultAnomalyConfig } from "../anomalies/index.ts";
import { evaluateValues, type ScreeningValues } from "./evaluate.ts";
import { numericFilters, smaFilters, parseScreenerQuery, screenerUrl, type ScreenerState, type NumericKey, type SmaKey } from "./filters.ts";
export const operatorSigns = {gte:"≥",gt:">",lte:"≤",lt:"<"};
export function conditionStates(state:ScreenerState) {
  return [...numericFilters.flatMap(def=>state.numeric[def.key] ? [{key:def.key,label:`${def.label} ${operatorSigns[state.numeric[def.key]!.operator]} ${state.numeric[def.key]!.value}`,state:{...state,numeric:{[def.key]:state.numeric[def.key]},sma:{}}}] : []),
    ...smaFilters.flatMap(key=>state.sma[key]===undefined?[]:[{key,label:`Price ${state.sma[key]?"above":"at or below"} ${key==="aboveSma20"?"SMA20":"SMA50"}`,state:{...state,numeric:{},sma:{[key]:state.sma[key]}}}])];
}
export function removeCondition(state:ScreenerState,key:NumericKey|SmaKey):ScreenerState {
  const next={...state,numeric:{...state.numeric},sma:{...state.sma}};delete next.numeric[key as NumericKey];delete next.sma[key as SmaKey];return next;
}
export function screeningCounts(rows:readonly ScreeningValues[],state:ScreenerState) {
  const counts={match:0,no_match:0,unavailable:0,failed:0};for(const row of rows)counts[evaluateValues(row,state).status]++;return counts;
}
export function conditionCoverage(rows:readonly ScreeningValues[],state:ScreenerState) {
  return conditionStates(state).map(condition=>({...condition,counts:screeningCounts(rows,condition.state)}));
}
export const researchPresets=[
  {label:"High relative volume",description:`Relative volume ≥ ${defaultAnomalyConfig.relativeVolumeThreshold}×`,params:{relVolume:String(defaultAnomalyConfig.relativeVolumeThreshold)}},
  {label:"Positive return deviation",description:`Signed return z-score ≥ ${defaultAnomalyConfig.returnZThreshold}σ`,params:{returnZScore:String(defaultAnomalyConfig.returnZThreshold)}},
  {label:"Negative return deviation",description:`Signed return z-score ≤ −${defaultAnomalyConfig.returnZThreshold}σ`,params:{returnZScore:String(-defaultAnomalyConfig.returnZThreshold),returnZScoreOp:"lte"}},
  {label:"Positive momentum",description:"20D return > 0% and price above SMA20",params:{return20d:"0",return20dOp:"gt",aboveSma20:"true"}},
] as const;
export function screenerStockHref(symbol:string,state:ScreenerState):string {
  const params=new URLSearchParams();if(state.date)params.set("date",state.date);
  params.set("screen",screenerUrl(state).split("?")[1]??"");
  return `/stocks/${encodeURIComponent(symbol)}?${params}`;
}
/** Accept filter query data only, never a destination URL. */
export function screenerReturnHref(raw:unknown):string|null {
  if(typeof raw!=="string" || raw.length>1800)return null;
  const params:Record<string,string|string[]>={};for(const [key,value] of new URLSearchParams(raw)){const previous=params[key];params[key]=previous===undefined?value:Array.isArray(previous)?[...previous,value]:[previous,value];}
  const parsed=parseScreenerQuery(params);return parsed.errors.length?null:`${screenerUrl(parsed.state)}#screener-results-heading`;
}
export function metricDistribution(rows:readonly ScreeningValues[],key:NumericKey,state:ScreenerState) {
  const definition=numericFilters.find(item=>item.key===key)!;
  const points=rows.flatMap(row=>row.failed || (state.date && row.asOf!==state.date) || row.numeric[key]===null?[]:[{symbol:row.symbol,value:row.numeric[key]!*(definition.percent?100:1),matches:evaluateValues(row,state).status==="match"}]).filter(point=>Number.isFinite(point.value)).sort((a,b)=>a.value-b.value||a.symbol.localeCompare(b.symbol));
  const low=points[0]?.value??0,high=points.at(-1)?.value??0;
  return {points,low,high,missing:rows.filter(row=>!row.failed && ((state.date && row.asOf!==state.date)||row.numeric[key]===null)).length,failed:rows.filter(row=>row.failed).length};
}

import Link from "next/link";
import { conditionCoverage, conditionStates, screenerStockHref } from "@/lib/screener/exploration";
import { evaluateValues, type ScreeningValues } from "@/lib/screener/evaluate";
import { numericFilters, type ScreenerState } from "@/lib/screener/filters";
export function ConditionEvidence({rows,state}:{rows:ScreeningValues[];state:ScreenerState}) {
 const conditions=conditionCoverage(rows,state);
 if(!conditions.length)return null;
 return <details className="screen-condition-evidence"><summary>Why do securities match or fall outside this screen?</summary>
  <p>Each condition is evaluated independently across the entire tracked universe. Counts overlap and must not be added. Results require every active condition.</p>
  <div className="condition-evidence-table" role="region" aria-label="Condition coverage" tabIndex={0}><table className="data-table"><thead><tr><th>Condition</th><th>Matches alone</th><th>Does not match</th><th>Unavailable</th><th>Failed</th></tr></thead><tbody>{conditions.map(item=><tr key={item.key}><th scope="row">{item.label}</th><td>{item.counts.match}</td><td>{item.counts.no_match}</td><td>{item.counts.unavailable}</td><td>{item.counts.failed}</td></tr>)}</tbody></table></div>
  <details><summary>Inspect each security’s condition checks</summary><ul className="screen-security-checks">{rows.map(row=>{const result=evaluateValues(row,state);return <li key={row.symbol}><Link prefetch={false} href={screenerStockHref(row.symbol,state)}>{row.symbol}</Link><span>{result.status==="match"?"Matches every condition":result.status==="failed"?"Failed to load":result.status==="unavailable"?`Unavailable: ${result.missing.join(", ")}`:"Does not match every condition"}</span>{!row.failed&&<ul>{conditionStates(state).map(item=>{const status=evaluateValues(row,item.state).status;const definition=numericFilters.find(def=>def.key===item.key);const observed=definition?row.numeric[definition.key]:row.sma[item.key as "aboveSma20"|"aboveSma50"];const reading=status==="unavailable"?"Unavailable":typeof observed==="boolean"?(observed?"above":"at or below"):observed===null?"Unavailable":`${(observed*(definition?.percent?100:1)).toLocaleString("en-US",{maximumFractionDigits:2})}${definition?.percent?"%":item.key==="relVolume"?"×":"σ"}`;return <li key={item.key}>{item.label}: observed {reading} · {status==="match"?"passes":status==="unavailable"?"unavailable":"does not pass"}</li>;})}</ul>}</li>;})}</ul></details>
 </details>;
}

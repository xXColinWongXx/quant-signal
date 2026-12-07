import Link from "next/link";
import { type ScreenerState, screenerUrl } from "@/lib/screener/filters";
import { conditionStates, removeCondition } from "@/lib/screener/exploration";
export function AppliedFilters({ state }: { state: ScreenerState }) {
  const conditions=conditionStates(state);
  return <section aria-label="Applied filters" className="applied-screen"><p className="eyebrow">Applied conditions · all must match</p>{conditions.length ? <ul>{conditions.map(item=><li key={item.key} className="applied-filter"><span>{item.label}</span><Link prefetch={false} aria-label={`Remove ${item.label}`} href={screenerUrl(removeCondition(state,item.key))}>Remove ×</Link></li>)}</ul>:<p className="applied-none">All supported securities · no active filters</p>}</section>;
}

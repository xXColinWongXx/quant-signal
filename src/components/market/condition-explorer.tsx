import { defaultAnomalyConfig } from "@/lib/anomalies";
import { parseScreenerQuery, screenerUrl } from "@/lib/screener/filters";
import Link from 'next/link';
import type { ActivityRow } from '@/lib/unusual-activity/query';
import type { DailyBrief } from '@/lib/daily-brief/compare';
import { defaultExploration, exploreRows, marketFilters } from '@/lib/unusual-activity/exploration';
import { MarketSelection } from './exploration';

export function ConditionExplorer({ rows, brief, session, historical }: { rows: ActivityRow[]; brief?: DailyBrief; session: string | null; historical: boolean }) {
  const rules = ['returnZScore', 'relativeVolume', 'volumeZScore', 'volatilityPercentile'] as const;
  const definitions = { returnZScore: 'Absolute return z-score ≥ 2σ', relativeVolume: 'Volume ≥ 2× its prior 20-session mean', volumeZScore: 'Volume z-score ≥ 2σ', volatilityPercentile: 'Volatility historical rank ≥ 80 / 100' };
  return <section className="market-conditions" aria-labelledby="market-conditions-title"><h2 id="market-conditions-title">Explore the conditions</h2><p>Select a condition to reveal its securities in the results. A stock can meet more than one condition.</p>
    <div>{rules.map(filter => {
      const count = exploreRows(rows, brief, session, { ...defaultExploration, filter }).length;
      const evaluated = rows.filter(row => !row.failed && row.anomalies.asOf === session && row.anomalies.rules.some(rule => rule.id === filter && rule.status !== 'unavailable')).length;
      return <div className="market-condition" key={filter}><MarketSelection filter={filter}><span>{marketFilters[filter]}<small>{definitions[filter]}</small></span><strong className="numeric">{count}<small>of {evaluated} checked</small></strong></MarketSelection><div className="condition-track" aria-hidden="true"><span style={{ width: `${evaluated ? count / evaluated * 100 : 0}%` }} /></div><p>{rows.length - evaluated} unavailable for this check</p></div>;
    })}</div>
    <details><summary>Explore these conditions in Screener</summary><p className="reference-links"><Link href={screenerUrl(parseScreenerQuery({relVolume:String(defaultAnomalyConfig.relativeVolumeThreshold),...(session?{date:session}:{})}).state)}>Relative volume ≥ {defaultAnomalyConfig.relativeVolumeThreshold}× · {historical?session:"latest data"}</Link><Link href={screenerUrl(parseScreenerQuery({volumeZScore:String(defaultAnomalyConfig.volumeZThreshold),...(session?{date:session}:{})}).state)}>Volume z-score ≥ {defaultAnomalyConfig.volumeZThreshold}σ · {historical?session:"latest data"}</Link></p><p>Absolute return deviation requires both signed tails, and volatility percentile is not annualized volatility. These conditions are not approximated by a different Screener filter.</p></details>
  </section>;
}

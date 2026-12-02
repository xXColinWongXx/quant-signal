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
    <details><summary>Explore these conditions in Screener</summary>{historical ? <p>Screener uses latest stored data and cannot reproduce this historical session. Use the Market results for this date.</p> : <p className="reference-links"><Link href="/screener?relVolume=2">Relative volume ≥ 2× · latest data</Link><Link href="/screener?volumeZScore=2">Volume z-score ≥ 2σ · latest data</Link></p>}<p>Absolute return deviation and volatility percentile are not represented by the current Screener filters.</p></details>
  </section>;
}

import type { ActivityRow } from './query.ts';
import type { DailyBrief } from '../daily-brief/compare.ts';
import { activitySortOptions, type ActivitySort } from './sorting.ts';

export const marketFilters = {
  flagged: 'Unusual activity', all: 'All tracked securities', advancing: 'Advancing', declining: 'Declining', unchanged: 'Unchanged',
  unavailable: 'Return unavailable / other session', new: 'Newly unusual', persistent: 'Remain unusual', cleared: 'Conditions cleared', normal: 'No conditions in either session', comparisonUnavailable: 'Not fully comparable',
  returnZScore: 'Large Price Move', volumeZScore: 'Elevated Volume', relativeVolume: 'High Relative Volume', volatilityPercentile: 'Elevated Volatility',
} as const;
export type MarketFilter = keyof typeof marketFilters;
export type Exploration = { filter: MarketFilter; sort: ActivitySort; expanded: boolean; symbol: string };
export const defaultExploration: Exploration = { filter: 'flagged', sort: 'returnZScore', expanded: false, symbol: '' };
export function readExploration(params: Pick<URLSearchParams, 'get'>): Exploration {
  const filter = params.get('view') ?? '', sort = params.get('sort');
  const symbol = params.get('symbol') ?? '';
  return { filter: Object.hasOwn(marketFilters, filter) ? filter as MarketFilter : 'flagged',
    sort: activitySortOptions.some(option => option.value === sort) ? sort as ActivitySort : 'returnZScore',
    expanded: params.get('rows') === 'all', symbol: /^[A-Z0-9.\-]{1,12}$/.test(symbol) ? symbol : '' };
}
export function explorationParams(state: Exploration): URLSearchParams {
  const params = new URLSearchParams();
  if (state.filter !== 'flagged') params.set('view', state.filter);
  if (state.sort !== 'returnZScore') params.set('sort', state.sort);
  if (state.expanded) params.set('rows', 'all');
  if (state.symbol) params.set('symbol', state.symbol);
  return params;
}
export function explorationHref(date: string | null | undefined, state: Exploration, hash = '') {
  const params = explorationParams(state);
  if (date) params.set('date', date);
  return `/market${params.size ? `?${params}` : ''}${hash}`;
}
/** Whitelist Market's own state; never accept a return URL or arbitrary redirect. */
export function marketReturnHref(raw: string | string[] | undefined, date?: string | null) {
  return explorationHref(date, readExploration(new URLSearchParams(typeof raw === 'string' ? raw : '')), '#market-results');
}
export function exploreRows(rows: readonly ActivityRow[], brief: Pick<DailyBrief, "entries"> | undefined, session: string | null, state: Exploration): ActivityRow[] {
  const transitions = new Map(brief?.entries.map(entry => [entry.symbol, entry.transition]));
  return rows.filter(row => {
    if (state.symbol && row.symbol !== state.symbol) return false;
    const same = !row.failed && session !== null && row.metrics.asOf === session;
    const value = row.metrics.return1d.value;
    const available = same && value !== null && Number.isFinite(value);
    switch (state.filter) {
      case 'all': return true;
      case 'advancing': return available && value! > 0;
      case 'declining': return available && value! < 0;
      case 'unchanged': return available && value === 0;
      case 'unavailable': return !available;
      case 'flagged': return same && row.anomalies.asOf === session && row.anomalies.status === 'flagged';
      case 'new': case 'persistent': case 'cleared': case 'normal': return transitions.get(row.symbol) === state.filter;
      case 'comparisonUnavailable': return transitions.get(row.symbol) === 'unavailable';
      default: return same && row.anomalies.asOf === session && row.anomalies.rules.some(rule => rule.id === state.filter && rule.status === 'triggered');
    }
  });
}

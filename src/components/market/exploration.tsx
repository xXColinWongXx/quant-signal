"use client";

import Link, { useLinkStatus } from 'next/link';
import { useSearchParams } from 'next/navigation';
import { createContext, useContext, type ComponentProps, type ReactNode } from 'react';
import { defaultExploration, explorationHref, explorationParams, marketFilters, readExploration, type Exploration, type MarketFilter } from '@/lib/unusual-activity/exploration';

const Context = createContext<{ state: Exploration; date: string | null; update: (patch: Partial<Exploration>) => void } | null>(null);
export const useMarketExploration = () => useContext(Context);

/** Only small UI state crosses this boundary. Server-rendered sections remain server children. */
export function MarketExploration({ children, date, initial = defaultExploration }: { children: ReactNode; date: string | null; initial?: Exploration }) {
  const params = useSearchParams();
  const state = params ? readExploration(params) : initial;
  function update(patch: Partial<Exploration>) {
    const next = { ...state, ...patch };
    // Native history updates filters without repeating the market-data query.
    window.history.pushState(null, '', explorationHref(params?.get('date'), next, window.location.hash));
  }
  return <Context.Provider value={{ state, date, update }}>{children}</Context.Provider>;
}

export function MarketSelection({ filter, children, className = '' }: { filter: MarketFilter; children: ReactNode; className?: string }) {
  const context = useMarketExploration();
  return <button type="button" className={`market-selection ${className}`} aria-pressed={context?.state.filter === filter && !context.state.symbol} onClick={() => context?.update({ filter, symbol: '', expanded: false })}>{children}</button>;
}

export function SelectionStatus() {
  const context = useMarketExploration();
  if (!context) return null;
  return <div className="market-selection-status"><p aria-live="polite">Exploring: <strong>{marketFilters[context.state.filter]}{context.state.symbol ? ` · ${context.state.symbol}` : ''}</strong></p><a href="#market-results">View results ↓</a><button type="button" onClick={() => context.update(defaultExploration)}>Reset exploration</button></div>;
}

/** Scoped to Market's provider; shared identities elsewhere retain their ordinary destinations. */
export function ResearchLink({ href, ...props }: ComponentProps<typeof Link>) {
  const context = useMarketExploration();
  let destination = href;
  if (context && typeof href === 'string' && href.startsWith('/stocks/')) {
    const [path, query] = href.split('?');
    const params = new URLSearchParams(query);
    if (context.date) params.set('date', context.date);
    params.set('market', explorationParams(context.state).toString());
    destination = `${path}?${params}`;
  }
  return <Link {...props} href={destination} />;
}

export function SessionLink({ href, children, ...props }: ComponentProps<typeof Link>) {
  const context = useMarketExploration();
  const date = typeof href === 'string' ? new URLSearchParams(href.split('?')[1]).get('date') : null;
  return <Link {...props} scroll={false} href={context ? explorationHref(date, context.state) : href}>{children}<SessionPending /></Link>;
}

export function ExplorationFields() {
  const context = useMarketExploration();
  return context ? [...explorationParams(context.state)].map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />) : null;
}

function SessionPending() {
  const { pending } = useLinkStatus();
  return <span role="status" className="session-pending">{pending ? "Loading session…" : ""}</span>;
}

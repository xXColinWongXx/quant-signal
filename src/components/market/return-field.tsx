"use client";
import { useState, type CSSProperties } from 'react';
import type { sessionReturns } from '@/lib/unusual-activity/breadth';
import { directionClass } from '@/lib/semantic-colors';
import { formatActivityValue } from '@/lib/unusual-activity/formatting';
import { useMarketExploration } from './exploration';

export function ReturnField({ marks }: { marks: ReturnType<typeof sessionReturns> }) {
  const context = useMarketExploration();
  const [hovered, setHovered] = useState<string | null>(null);
  const inspected = marks.find(mark => mark.symbol === (hovered ?? context?.state.symbol));
  if (!marks.length) return <p className="session-field-empty">No selected-session returns are available to draw.</p>;
  const bound = Math.max(.01, ...marks.map(mark => Math.abs(mark.value)));
  return <figure className="session-field">
    <div className="session-field-marks" role="group" aria-label="Selected-session daily returns, lowest to highest. Use arrow keys to inspect; Enter to show a security in results.">
      {marks.map((mark, index) => <button key={mark.symbol} type="button" aria-label={`${mark.symbol} ${formatActivityValue(mark.value, 'return')}${mark.flagged ? ', flagged' : ''}`} aria-pressed={context?.state.symbol === mark.symbol} className="session-mark" data-flagged={mark.flagged} data-direction={mark.value > 0 ? 'up' : mark.value < 0 ? 'down' : 'flat'} style={{ '--h': `${Math.max(1.5, Math.abs(mark.value) / bound * 100)}%`, '--i': index } as CSSProperties}
        tabIndex={index === Math.max(0, marks.findIndex(item => item.symbol === (hovered ?? context?.state.symbol))) ? 0 : -1}
        onMouseEnter={() => setHovered(mark.symbol)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(mark.symbol)} onBlur={() => setHovered(null)}
        onKeyDown={event => { const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0; if (offset || event.key === 'Home' || event.key === 'End') { event.preventDefault(); const target = event.key === 'Home' ? 0 : event.key === 'End' ? marks.length - 1 : (index + offset + marks.length) % marks.length; (event.currentTarget.parentElement?.children[target] as HTMLElement)?.focus(); } }}
        onClick={() => context?.update({ filter: 'all', symbol: mark.symbol, expanded: false })}><span>{mark.symbol}</span></button>)}
    </div>
    <figcaption><span className={directionClass(marks[0].value)}>{marks[0].symbol} {formatActivityValue(marks[0].value, 'return')}</span><span>Each mark is one tracked stock’s 1D return, lowest to highest: rises above the line, declines below. Brighter marks are flagged by the anomaly engine.</span><span className={directionClass(marks.at(-1)!.value)}>{marks.at(-1)!.symbol} {formatActivityValue(marks.at(-1)!.value, 'return')}</span></figcaption>
    <p className="return-inspection" aria-live="polite">{inspected ? <><strong>{inspected.symbol}</strong> <span className={directionClass(inspected.value)}>{formatActivityValue(inspected.value, 'return')}</span> · {inspected.flagged ? 'Unusual activity flagged' : 'No flag among available checks'} · Select to show evidence below.</> : 'Hover or focus a mark to inspect. Select it to show its evidence in results.'}</p>
  </figure>;
}

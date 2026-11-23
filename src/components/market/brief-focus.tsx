import Link from 'next/link';
import type { DailyBrief } from '@/lib/daily-brief/compare';
import type { ActivityRow } from '@/lib/unusual-activity/query';
import { prioritizeBrief } from '@/lib/daily-brief/prioritize';
import { formatActivityValue as format } from '@/lib/unusual-activity/formatting';
import { Sparkline } from './sparkline';

export function BriefFocus({brief,rows}:{brief:DailyBrief;rows:readonly ActivityRow[]}) {
  const focus=prioritizeBrief(brief);
  if(!focus.length)return <p className="brief-quiet">No comparable changes to highlight. Explore current-session leaders below; missing comparisons remain unknown.</p>;
  return <div className="brief-focus">{focus.map(({entry,category,metric},index)=>{
    const row=rows.find(r=>r.symbol===entry.symbol && r.metrics.asOf===brief.session);
    const z=brief.changes.returnZScore.find(c=>c.symbol===entry.symbol);
    const rv=row?.metrics.relativeVolume.value;
    const percentile=row?.anomalies.rules.find(r=>r.id==='volatilityPercentile')?.result.value;
    const change=metric?brief.changes[metric].find(c=>c.symbol===entry.symbol):z;
    const type=metric==='relativeVolume'?'ratio':metric==='volatilityPercentile'?'percentile':metric==='return20d'?'return':'z-score';
    const explanation=entry.transition==='cleared'?'No configured anomaly conditions remain.':entry.added.length?`New: ${entry.added.join(' · ')}`:entry.removed.length?`Cleared: ${entry.removed.join(' · ')}`:'A change in the measured value; qualification still comes from the anomaly engine.';
    return <article key={entry.symbol} className="brief-feature">
      <p className="brief-kicker"><span className="numeric">0{index+1}</span> {category}</p>
      <div className="brief-security"><div><Link href={`/stocks/${encodeURIComponent(entry.symbol)}`} className="brief-symbol">{entry.symbol}</Link><p className="text-sm text-slate-600">{entry.name}</p></div>{row && <Sparkline symbol={entry.symbol} history={row.sparkline}/>}</div>
      <div className="brief-move"><strong className="numeric">{format(row?.metrics.return1d.value??null,'return')}</strong><span>latest session</span></div>
      <p className="brief-evidence">{explanation}</p>
      {change && <p className="brief-transition"><span>{metric==='relativeVolume'?'Relative volume':metric==='volatilityPercentile'?'Volatility percentile':metric==='return20d'?'20-session return':'Return z-score'}</span><strong className="numeric">{format(change.before,type)} <span aria-label="to">→</span> {format(change.after,type)}</strong></p>}
      {rv!==null && rv!==undefined && Number.isFinite(rv) && <div className="brief-volume"><div><Link href="/learn/glossary#relativeVolume">Relative volume</Link><strong className="numeric">{format(rv,'ratio')}</strong></div><svg viewBox="0 0 200 18" role="img" aria-label={`Relative volume ${rv.toFixed(2)} times prior average; vertical marker is 1 times. Scale 0 to ${Math.max(2,rv).toFixed(2)}.`}><rect x="0" y="5" width="200" height="8" fill="currentColor" opacity=".12"/><rect x="0" y="5" width={200*rv/Math.max(2,rv)} height="8" fill="currentColor"/><line x1={200/Math.max(2,rv)} x2={200/Math.max(2,rv)} y1="1" y2="17" stroke="var(--foreground)" strokeWidth="2"/></svg><span className="text-xs text-slate-500">Marker: 1× prior average · scale adjusts</span></div>}
      {metric==='volatilityPercentile' && percentile!==null && percentile!==undefined && <p className="text-xs">Historical position <meter min={0} max={100} value={percentile} aria-label={`Volatility percentile ${percentile}`}/> {format(percentile,'percentile')}</p>}
      <Link className="brief-analyze" href={`/stocks/${encodeURIComponent(entry.symbol)}`}>Analyze {entry.symbol} →</Link>
    </article>;
  })}</div>;
}

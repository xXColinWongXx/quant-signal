import { stockHref } from "@/lib/market-data/sessions";
import { ResearchLink as Link } from "@/components/market/exploration";
import { interpretValue } from "@/lib/education/interpretation";
import type { DailyBrief } from "@/lib/daily-brief/compare";
import type { ActivityRow } from "@/lib/unusual-activity/query";
import { prioritizeBrief } from "@/lib/daily-brief/prioritize";
import { formatActivityValue as format } from "@/lib/unusual-activity/formatting";
import { MetricValue } from "./presentation";
import { BriefPricePreview, PercentileRail } from "./evidence-visuals";
import { BriefComparisons } from "./brief-comparisons";

export function BriefFocus({ brief, rows, compact=false, session }: { brief: DailyBrief; rows: readonly ActivityRow[]; compact?:boolean; session?: string | null }) {
  const focus = prioritizeBrief(brief, 3, rows);
  if (!focus.length) return <p className="brief-quiet">No comparable changes to highlight. Explore current-session leaders below; missing comparisons remain unknown.</p>;
  const stories = focus.map(item => {
    const row = rows.find(row => row.symbol === item.entry.symbol && row.metrics.asOf === brief.session);
    const z = brief.changes.returnZScore.find(change => change.symbol === item.entry.symbol);
    return { ...item, row, before: z?.before ?? null, after: z?.after ?? row?.anomalies.rules.find(rule => rule.id === "returnZScore")?.result.value ?? null };
  });
  return <div className="brief-focus">
    <div className="brief-stories">{stories.map(({ entry, category, metric, row }, index) => {
      const leadReason = row?.anomalies.reasons.find(reason => entry.added.includes(reason.label)) ?? row?.anomalies.reasons[0];
      const evidenceMetric = metric ?? (leadReason?.id === 'volumeZScore' ? 'relativeVolume' : leadReason?.id ?? null);
      const evidenceChange = evidenceMetric ? brief.changes[evidenceMetric].find(change => change.symbol === entry.symbol) : null;
      const evidenceFormat = evidenceMetric === 'relativeVolume' ? 'ratio' : evidenceMetric === 'volatilityPercentile' ? 'percentile' : evidenceMetric === 'return20d' ? 'return' : 'z-score';
      const evidenceLabel = evidenceMetric === 'relativeVolume' ? 'Relative volume' : evidenceMetric === 'volatilityPercentile' ? 'Volatility historical rank' : evidenceMetric === 'return20d' ? '20-session return' : 'Return z-score';
      const change = metric ? brief.changes[metric].find(change => change.symbol === entry.symbol) : null;
      const explanation = entry.transition === "cleared" ? "No configured anomaly conditions remain."
        : entry.added.length ? `${entry.transition === "persistent" ? "Additional condition" : "New"}: ${entry.added.join(" · ")}`
        : entry.removed.length ? `Cleared: ${entry.removed.join(" · ")}`
        : entry.currentReasons.length && entry.transition === "persistent" ? `Still unusual: ${entry.currentReasons.join(" · ")}`
        : "Metric changed; ranking alone does not mean unusual activity.";
      return <article key={entry.symbol} className={`brief-feature ${index === 0 ? "brief-lead" : "brief-support"}`}>
        <div className="brief-security">
          <div><h3><Link href={stockHref(entry.symbol, session)} aria-label={`Analyze ${entry.symbol}`} className="brief-symbol">{entry.symbol}</Link><span className="brief-transition-state">{category}</span></h3><p title={entry.name}>{entry.name}</p></div>
          <div className="brief-move"><strong><MetricValue value={row?.metrics.return1d.value ?? null} format="return" /></strong><span>1D</span></div>
        </div>
        {!compact && index === 0 && <BriefPricePreview symbol={entry.symbol} history={row?.sparkline} previousSession={brief.previousSession} currency={row?.currency} />}
        <p className="brief-evidence">{explanation}{index === 0 && leadReason && <small>{interpretValue(leadReason.id, leadReason.result.value)}</small>}</p>
        {compact && evidenceChange && <p className="brief-paired-evidence"><span>{evidenceLabel}</span><span className="numeric">{format(evidenceChange.before, evidenceFormat)} <span aria-label="to">→</span> <strong>{format(evidenceChange.after, evidenceFormat)}</strong></span><small>Preceding → selected session</small></p>}
        {!compact && change && metric !== "returnZScore" && <p className="brief-fallback-change numeric">{metric === "relativeVolume" ? "Relative volume" : metric === "volatilityPercentile" ? "Volatility percentile" : "20-session return"}: {format(change.before,metric === "relativeVolume" ? "ratio" : metric === "volatilityPercentile" ? "percentile" : "return")} → {format(change.after,metric === "relativeVolume" ? "ratio" : metric === "volatilityPercentile" ? "percentile" : "return")}</p>}
        {metric === "volatilityPercentile" && <PercentileRail value={row?.anomalies.rules.find(rule => rule.id === "volatilityPercentile")?.result.value} />}
      </article>;
    })}</div>
    {!compact && <BriefComparisons entries={stories.map(story => ({symbol:story.entry.symbol,before:story.before,after:story.after,relativeVolume:story.row?.metrics.relativeVolume.value ?? null}))} />}
  </div>;
}

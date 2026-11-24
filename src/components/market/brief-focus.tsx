import Link from "next/link";
import { interpretValue } from "@/lib/education/interpretation";
import type { DailyBrief } from "@/lib/daily-brief/compare";
import type { ActivityRow } from "@/lib/unusual-activity/query";
import { prioritizeBrief } from "@/lib/daily-brief/prioritize";
import { formatActivityValue as format } from "@/lib/unusual-activity/formatting";
import { MetricValue } from "./presentation";
import { BriefPricePreview, DeviationRail, VolumeRail, PercentileRail } from "./evidence-visuals";

export function BriefFocus({ brief, rows }: { brief: DailyBrief; rows: readonly ActivityRow[] }) {
  const focus = prioritizeBrief(brief);
  if (!focus.length) return <p className="brief-quiet">No comparable changes to highlight. Explore current-session leaders below; missing comparisons remain unknown.</p>;
  return <div className={`brief-focus brief-focus-${focus.length}`}>{focus.map(({ entry, category, metric }, index) => {
    const row = rows.find(row => row.symbol === entry.symbol && row.metrics.asOf === brief.session);
    const z = brief.changes.returnZScore.find(change => change.symbol === entry.symbol);
    const currentZ = row?.anomalies.rules.find(rule => rule.id === "returnZScore")?.result.value;
    const percentile = row?.anomalies.rules.find(rule => rule.id === "volatilityPercentile")?.result.value;
    const change = metric ? brief.changes[metric].find(change => change.symbol === entry.symbol) : null;
    const leadReason = row?.anomalies.reasons.find(reason => entry.added.includes(reason.label));
    const explanation = entry.transition === "cleared" ? "No configured anomaly conditions remain."
      : entry.added.length ? `New: ${entry.added.join(" · ")}`
      : entry.removed.length ? `Cleared: ${entry.removed.join(" · ")}`
      : "Metric changed; ranking alone does not mean unusual activity.";
    return <article key={entry.symbol} className={`brief-feature ${index === 0 ? "brief-lead" : "brief-support"}`}>
      <p className="brief-kicker"><span className="numeric">0{index + 1}</span>{category}</p>
      <div className="brief-security">
        <div><Link href={`/stocks/${encodeURIComponent(entry.symbol)}`} className="brief-symbol">{entry.symbol}</Link><p title={entry.name}>{entry.name}</p></div>
        <div className="brief-move"><strong><MetricValue value={row?.metrics.return1d.value ?? null} format="return" /></strong><span>1D return</span></div>
      </div>
      <BriefPricePreview symbol={entry.symbol} history={row?.sparkline} previousSession={brief.previousSession} currency={row?.currency} />
      <p className="brief-evidence">{explanation}{index === 0 && leadReason && <small>{interpretValue(leadReason.id, leadReason.result.value)}</small>}</p>
      <div className="brief-evidence-grid">
        <DeviationRail before={z?.before} after={z?.after ?? currentZ} />
        {metric === "volatilityPercentile" ? <PercentileRail value={percentile} /> : <VolumeRail value={row?.metrics.relativeVolume.value} />}
      </div>
      {change && metric !== "returnZScore" && <p className="brief-fallback-change numeric">{metric === "relativeVolume" ? "Relative volume" : metric === "volatilityPercentile" ? "Volatility percentile" : "20-session return"}: {format(change.before,metric === "relativeVolume" ? "ratio" : metric === "volatilityPercentile" ? "percentile" : "return")} → {format(change.after,metric === "relativeVolume" ? "ratio" : metric === "volatilityPercentile" ? "percentile" : "return")}</p>}
      <Link className="brief-analyze" href={`/stocks/${encodeURIComponent(entry.symbol)}`}>Analyze {entry.symbol} →</Link>
    </article>;
  })}</div>;
}

import { MetricHelp } from "@/components/education/metric-help";
import { interpretRuleBrief } from "@/lib/education/interpretation";
import type { AnomalySnapshot } from "@/lib/anomalies";
import { unavailableMessage } from "@/lib/unusual-activity/formatting";
import { MetricValue } from "./presentation";

export function ActivityEvidence({ snapshot }: { snapshot: AnomalySnapshot }) {
  const triggered = snapshot.rules.filter(rule => rule.status === "triggered");
  const remaining = snapshot.rules.filter(rule => rule.status !== "triggered");
  function ruleEvidence(rule: AnomalySnapshot["rules"][number]) {
    return <div key={rule.id} className={`evidence-item ${rule.status === "triggered" ? "evidence-triggered" : ""}`}>
      <div className="flex items-start justify-between gap-3"><div><h3 className="text-xs font-medium">{rule.label}</h3><MetricHelp id={rule.id} label="Understand this metric" value={rule.result.value} /></div><span className="numeric shrink-0 text-sm font-semibold"><MetricValue value={rule.result.value} format={rule.id === "relativeVolume" ? "ratio" : rule.id === "volatilityPercentile" ? "percentile" : "z-score"} /></span></div>
      <p className="mt-1">{rule.status === "triggered" ? "◆ Flagged" : rule.status === "unavailable" ? "Unavailable" : "Not flagged"}</p>
      <p className="mt-1 text-xs leading-5">{interpretRuleBrief(rule)}</p>
      <p className="mt-2 text-xs">Configured threshold: {rule.absolute ? "absolute value" : "value"} ≥ {rule.threshold} {rule.unit}.</p>
      <details className="mt-2 text-xs"><summary className="cursor-pointer text-teal-800">Rule methodology</summary><p className="mt-2">{rule.absolute ? "Absolute value" : "Value"} ≥ {rule.threshold} {rule.unit}. Baseline: {rule.baseline}. Rules compare full-precision values.</p></details>
      {rule.status === "unavailable" && <p className="text-xs">{unavailableMessage(rule.result.reason)}</p>}
    </div>;
  }
  return <aside className="analysis-evidence" aria-labelledby="activity-evidence-title">

    <h2 id="activity-evidence-title" className="text-lg font-semibold">{snapshot.status === "flagged" ? "Why it stands out" : snapshot.status === "not_flagged" ? "Within tested ranges" : "Incomplete picture"}</h2>
    <p className="mt-2 text-xs leading-5 text-slate-500">{snapshot.status === "flagged" ? "These conditions compare this stock with its own prior history." : snapshot.status === "not_flagged" ? "Available checks are within their historical thresholds." : "Some historical checks could not be completed. Missing checks remain unknown."}</p>
    {triggered.length > 0 && <div className="mt-4">{triggered.map(ruleEvidence)}</div>}
    {remaining.length > 0 && <details className="mt-3 text-sm"><summary>Other activity checks ({remaining.length}){remaining.some(rule => rule.status === "unavailable") ? " · incomplete" : ""}</summary>{remaining.map(ruleEvidence)}</details>}
    <p className="mt-2 text-xs leading-5 text-slate-500">Historical unusualness, not a prediction.</p>
  </aside>;
}

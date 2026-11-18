import { interpretValue } from "@/lib/education/interpretation";
import type { AnomalySnapshot } from "@/lib/anomalies";
import { unavailableMessage } from "@/lib/unusual-activity/formatting";

/** The engine supplies the triggered reasons and thresholds; this component only explains them. */
export function ActivityReasons({ anomalies, expanded = false }: { anomalies: AnomalySnapshot; expanded?: boolean }) {
  const unavailable = anomalies.rules.filter((rule) => rule.status === "unavailable");
  const evidence = <>
      <ul className="mt-2 space-y-2 text-sm text-slate-600">
        {anomalies.reasons.map((reason) => <li key={reason.id}>
          <span className="font-medium text-slate-800">{reason.label}: </span>
          {reason.absolute ? "Absolute value of " : ""}{reason.result.value?.toFixed(2)} {reason.unit} ≥ {reason.threshold} {reason.unit}.
          <span className="block text-xs text-slate-500">{interpretValue(reason.id, reason.result.value)} Baseline: {reason.baseline}.</span>
        </li>)}
      </ul>
    <p className="text-xs text-slate-500">{anomalies.evaluatedRules} of {anomalies.rules.length} rules evaluated. Display values are rounded; conditions use full precision.</p>
  </>;
  return <div className="space-y-2 border-l-2 border-amber-400 bg-amber-50/40 p-3">
    {!expanded && <>
    <h3 className="text-sm font-semibold text-amber-950">Why flagged</h3>
    <div className="flex flex-wrap gap-2" aria-label="Activity labels">
      {anomalies.reasons.map((reason) => <span key={reason.id} className="activity-label">{reason.label}</span>)}
    </div>
    </>}
    {expanded ? evidence : <details>
      <summary className="cursor-pointer text-xs font-medium text-amber-950">Evidence and historical baseline</summary>
      {evidence}
    </details>}

    {unavailable.length > 0 && <details className="text-xs text-slate-600">
      <summary className="w-fit cursor-pointer rounded font-medium">Unavailable checks ({unavailable.length})</summary>
      <ul className="mt-2 space-y-1">{unavailable.map((rule) => <li key={rule.id}>{rule.label}: {unavailableMessage(rule.result.reason)}</li>)}</ul>
    </details>}
  </div>;
}

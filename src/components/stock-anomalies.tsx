import type { AnomalySnapshot } from "@/lib/anomalies";
import type { AnomalyResult } from "@/lib/anomalies/types";

const explanations: Record<NonNullable<AnomalyResult["reason"]>, string> = {
  insufficient_history: "Not enough observations for the full baseline.",
  invalid_date: "History contains an invalid date.",
  duplicate_date: "History contains duplicate dates.",
  missing_evaluation_date: "No observation exists for the evaluation date.",
  missing_close: "A required closing price is missing.",
  invalid_close: "A required closing price is invalid.",
  missing_volume: "The current source supplies no volume for this window.",
  invalid_volume: "A required volume value is invalid.",
  zero_volume_baseline: "Prior average volume is zero.",
  zero_standard_deviation: "The baseline has no variation; a z-score is undefined.",
  non_finite_result: "The calculation exceeds supported numeric limits.",
};
const summaries = {
  flagged: "Activity meets one or more configured conditions.",
  not_flagged: "No configured conditions met. All four rules were evaluated.",
  incomplete: "No conditions met among available rules. Assessment is incomplete.",
  unavailable: "Not enough valid data to evaluate any rules.",
};

export function StockAnomalies({ snapshot }: { snapshot: AnomalySnapshot }) {
  return <section aria-labelledby="anomalies-heading" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
    <h2 id="anomalies-heading" className="text-xl font-semibold tracking-tight">Historical activity context</h2>
    <p className="mt-2 text-sm text-slate-600">{summaries[snapshot.status]}</p>
    <p className="mt-2 text-xs text-slate-500">{snapshot.asOf ? `As of ${snapshot.asOf} · ` : ""}{snapshot.evaluatedRules} of {snapshot.rules.length} rules evaluated · Completed daily observations</p>
    {snapshot.reasons.length > 0 && <ul aria-label="Flagged activity" className="mt-4 flex flex-wrap gap-2">
      {snapshot.reasons.map((reason) => <li key={reason.id} className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-900">{reason.label}</li>)}
    </ul>}
    <dl className="mt-6 grid gap-4 sm:grid-cols-2">
      {snapshot.rules.map((rule) => <div key={rule.id} className="rounded-xl border border-slate-200 p-4">
        <dt className="font-medium">{rule.label}</dt>
        <dd className="mt-2 text-xl font-semibold tabular-nums">{rule.result.value === null ? "Unavailable" : `${rule.result.value.toFixed(2)} ${rule.unit}`}</dd>
        <dd className="mt-2 text-sm text-slate-600">{rule.status === "triggered" ? "Condition met" : rule.status === "not_triggered" ? "Condition not met" : "Not evaluated"}</dd>
        <dd className="mt-2 text-xs leading-5 text-slate-500">
          Rule: {rule.absolute ? "absolute value" : "value"} ≥ {rule.threshold} {rule.unit}. {rule.baseline}.
          {rule.result.reason && <span className="mt-1 block">{explanations[rule.result.reason]}</span>}
        </dd>
      </div>)}
    </dl>
    <p className="mt-5 text-xs leading-5 text-slate-500">Baselines exclude the evaluation session. Percentiles use midpoint ranks for ties. These adjustable conditions describe historical unusualness, not buy/sell recommendations or predictions. Display values are rounded; rules use full precision.</p>
  </section>;
}

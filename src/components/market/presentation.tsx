import type { AnomalySnapshot } from "@/lib/anomalies";
import { formatActivityValue, type ActivityFormat } from "@/lib/unusual-activity/formatting";
import { directionClass } from "@/lib/semantic-colors";

export function MetricValue({ value, format, currency = "USD" }: { value: number | null; format: ActivityFormat; currency?: string }) {
  // Only returns carry direction colour; ratios, z-scores, volatility and percentiles stay neutral.
  const direction = format === "return" ? directionClass(value) : "";
  return <span className={direction ? `numeric ${direction}` : "numeric"}>{formatActivityValue(value, format, currency)}</span>;
}

export function ActivityBadges({ snapshot }: { snapshot?: AnomalySnapshot }) {
  if (!snapshot || snapshot.status === "unavailable") return <span className="text-xs text-slate-500">Activity unavailable</span>;
  if (snapshot.status !== "flagged") return <span className="text-xs text-slate-500">{snapshot.status === "incomplete" ? "Partial activity assessment" : "No unusual activity"}</span>;
  return <span className="flex flex-wrap gap-1">{snapshot.reasons.map(reason => <span key={reason.id} className="activity-label">{reason.label}</span>)}</span>;
}

/** A real percentile scale, never a composite signal score. */
export function PercentileScale({ value }: { value: number | null }) {
  if (value === null || !Number.isFinite(value)) return <p className="text-xs text-slate-500">Historical percentile unavailable</p>;
  return <div className="mt-3"><meter className="h-2 w-full accent-teal-800" min={0} max={100} value={value} aria-label="Historical volatility percentile" /><p className="mt-1 flex justify-between text-xs text-slate-500"><span>0</span><span>Percentile · {value.toFixed(1)}</span><span>100</span></p></div>;
}

export function UnavailableValue({ reason }: { reason: string }) {
  return <details className="text-xs text-slate-500"><summary className="cursor-pointer">Unavailable</summary><p className="max-w-48 whitespace-normal text-left leading-5">{reason}</p></details>;
}

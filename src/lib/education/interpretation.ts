import type { AnomalyRule, AnomalySnapshot } from "../anomalies/index.ts";
import type { MetricSnapshot } from "../metrics/index.ts";
import type { ConceptId } from "./concepts.ts";

export function interpretValue(id: ConceptId, value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "This value is unavailable; missing or invalid history is not zero or normal activity.";
  if (id === "relativeVolume") return `Trading activity was about ${value.toFixed(2)} times its prior 20-session average.`;
  if (id === "returnZScore" || id === "volumeZScore") return `${id === "returnZScore" ? "The daily return" : "Session volume"} was ${Math.abs(value).toFixed(2)} standard deviations ${value < 0 ? "below" : value > 0 ? "above" : "from"} its prior mean.`;
  if (id === "return1d" || id === "return5d" || id === "return20d") {
    const sessions = id === "return1d" ? 1 : id === "return5d" ? 5 : 20;
    return value === 0 ? `The closing price was unchanged over ${sessions} trading session${sessions === 1 ? "" : "s"}.` : `The closing price ${value > 0 ? "rose" : "fell"} ${Math.abs(value * 100) < 0.01 ? "less than 0.01" : Math.abs(value * 100).toFixed(2)}% over ${sessions} trading session${sessions === 1 ? "" : "s"}.`;
  }
  if (id === "volatility20d") return `Recent daily-return variability was ${(value * 100).toFixed(2)}% on an annualized scale; this is not a forecast return.`;
  if (id === "volatilityPercentile") return `Current volatility has a historical rank of ${value.toFixed(1)} out of 100. A higher rank means more variability relative to its own past; this is not a probability.`;
  if (id === "volume") return `${value.toLocaleString("en-US")} shares traded in the displayed session; this does not identify who traded.`;
  return "Read this value in the displayed currency and session context.";
}
/** A short interpretation; rule status comes from the engine, never rounded display values. */
export function interpretRuleBrief(rule: AnomalyRule): string {
  if (rule.status === "unavailable") return `${rule.label}: this check is unavailable.`;
  const meaning = interpretValue(rule.id, rule.result.value);
  if (rule.status !== "triggered") return `${meaning} It did not meet the ${rule.label} condition.`;
  return `${meaning} It met the ${rule.label} condition, so QuantSignal flagged this activity.`;
}
export function interpretRule(rule: AnomalyRule): string {
  if (rule.status === "unavailable") return `${rule.label}: unavailable; this check cannot establish whether activity was unusual.`;
  return `${interpretValue(rule.id, rule.result.value)} ${rule.status === "triggered" ? "This meets" : "This does not meet"} the ${rule.label} condition (${rule.absolute ? "absolute value " : ""}≥ ${rule.threshold} ${rule.unit}). Baseline: ${rule.baseline}.`;
}
export function interpretTrend(price: number | null, average: number | null, sessions: number): string {
  if (price === null || average === null || !Number.isFinite(price) || !Number.isFinite(average)) return `The ${sessions}-session price comparison is unavailable.`;
  return `The current close is ${price > average ? "above" : price < average ? "below" : "equal to"} its average closing price over the latest ${sessions} trading sessions.`;
}
export function stockExplanation(metrics: MetricSnapshot, snapshot: AnomalySnapshot, quote: { price: number; asOf: string } | null, symbol?: string) {
  const aligned = metrics.asOf !== null && metrics.asOf === snapshot.asOf;
  const reasons = aligned ? snapshot.rules.filter(rule => rule.status === "triggered") : [];
  const price = quote?.asOf === metrics.asOf ? quote.price : null;
  return [
    { title: "What happened", text: interpretValue("return1d", metrics.return1d.value).replace("The closing price", symbol ? `${symbol}’s closing price` : "The closing price") },
    { title: "What stood out", text: !aligned ? "The activity assessment has no matching session; unusualness cannot be established here." : reasons.length ? reasons.map(interpretRuleBrief).join(" ") : snapshot.status === "not_flagged" ? "All configured checks were evaluated; none met an unusual-activity condition. This does not forecast what comes next." : "No available check triggered, but the assessment is incomplete. Missing checks remain unknown." },
    { title: "Trading activity", text: interpretValue("relativeVolume", metrics.relativeVolume.value) },
    { title: "Volatility context", text: interpretValue("volatility20d", metrics.volatility20d.value) },
    { title: "Trend context", text: [interpretTrend(price, metrics.sma20.value, 20), interpretTrend(price, metrics.sma50.value, 50)].join(" ") },
    { title: "Limits of this evidence", text: `These measurements describe stored historical activity, not its cause, company quality, who traded or the next price move.${aligned && snapshot.evaluatedRules < snapshot.rules.length ? ` Only ${snapshot.evaluatedRules} of ${snapshot.rules.length} activity rules could be evaluated.` : ""}` },
  ];
}

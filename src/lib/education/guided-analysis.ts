import type { AnomalySnapshot, AnomalyRule } from "../anomalies/index.ts";
import type { MetricSnapshot } from "../metrics/index.ts";
import type { StockPrices } from "../market-data/prices.ts";
import type { ConceptId } from "./concepts.ts";
import { interpretValue, interpretTrend } from "./interpretation.ts";
import { formatActivityValue, type ActivityFormat } from "../unusual-activity/formatting.ts";

export type GuidedEvidence = { concept: ConceptId; value: string };
export type GuidedStep = { category: string; headline: string; explanation: string; evidence: GuidedEvidence[] };
export type GuidedAnalysis = { asOf: string | null; summary: string; notice: string | null; steps: GuidedStep[] };
const finite = (value: number | null | undefined): value is number => typeof value === "number" && Number.isFinite(value);

/** Interpretation only: all measurements and rule decisions arrive from the shared engines. */
export function guidedAnalysis({ symbol, metrics, snapshot, quote, freshness, currency = "USD" }: {
  symbol: string; metrics: MetricSnapshot; snapshot: AnomalySnapshot;
  quote: StockPrices["quote"]; freshness?: StockPrices["freshness"]; currency?: string;
}): GuidedAnalysis {
  const dated = metrics.asOf !== null;
  const aligned = dated && snapshot.asOf === metrics.asOf;
  const value = (key: keyof Omit<MetricSnapshot, "asOf">) => dated && finite(metrics[key].value) ? metrics[key].value : null;
  const rule = (id: AnomalyRule["id"]) => aligned ? snapshot.rules.find(item => item.id === id) : undefined;
  const usable = (item: AnomalyRule | undefined) => item && item.status !== "unavailable" && finite(item.result.value) ? item : undefined;
  const priceRule = usable(rule("returnZScore"));
  const volumeRules = [usable(rule("relativeVolume")), usable(rule("volumeZScore"))];
  const volatilityRule = usable(rule("volatilityPercentile"));
  const evidence = (concept: ConceptId, number: number | null | undefined, format: ActivityFormat): GuidedEvidence[] => finite(number) ? [{ concept, value: formatActivityValue(number, format, currency) }] : [];
  const movement = value("return1d") === null ? `${symbol}’s latest-session return is unavailable.` : interpretValue("return1d", value("return1d")).replace("The closing price", `${symbol}’s closing price`);
  const unusual = !priceRule ? "The price-move check is unavailable; unusualness cannot be established." : priceRule.status === "triggered" ? `The return met QuantSignal’s ${priceRule.label} condition relative to this stock’s own prior returns.` : `The return did not meet QuantSignal’s ${priceRule.label} condition. This does not establish a typical range or predict the next move.`;
  const volumeFlags = volumeRules.filter(item => item?.status === "triggered");
  const volumeStatus = volumeFlags.length ? `Trading activity met ${volumeFlags.map(item => item!.label).join(" and ")}.` : volumeRules.every(Boolean) ? "Neither configured volume condition was met." : "Available volume evidence does not establish a complete activity assessment.";
  const volume = [finite(value("relativeVolume")) ? interpretValue("relativeVolume", value("relativeVolume")) : "Relative volume is unavailable.", volumeStatus, "Volume does not identify trade intent or who traded."].join(" ");
  const price = dated && quote?.asOf === metrics.asOf && finite(quote.price) ? quote.price : null;
  const sma20 = value("sma20"), sma50 = value("sma50");
  const trendSummary = price !== null && sma20 !== null && sma50 !== null && price > sma20 && price > sma50 ? "The close remains above both its 20-session and 50-session averages." : price !== null && sma20 !== null && sma50 !== null && price < sma20 && price < sma50 ? "The close is below both its 20-session and 50-session averages." : [interpretTrend(price, sma20, 20), interpretTrend(price, sma50, 50)].join(" ");
  const trend = [value("return5d") !== null ? interpretValue("return5d", value("return5d")) : "The 5-session return is unavailable.", value("return20d") !== null ? interpretValue("return20d", value("return20d")) : "The 20-session return is unavailable.", trendSummary].join(" ");
  const volatilityStatus = !volatilityRule ? "The historical volatility check is unavailable." : volatilityRule.status === "triggered" ? "Recent volatility is elevated relative to this stock’s own history under the configured rule." : "Recent volatility did not meet the configured Elevated Volatility condition.";
  const volatility = [value("volatility20d") !== null ? interpretValue("volatility20d", value("volatility20d")) : "Realized volatility is unavailable.", volatilityStatus, "Volatility does not establish investment quality."].join(" ");
  const reasons = aligned ? snapshot.reasons.filter(item => item.status === "triggered" && finite(item.result.value)) : [];
  const complete = aligned && snapshot.rules.length > 0 && snapshot.rules.every(item => Boolean(usable(item)));
  const flags = reasons.length ? `QuantSignal flagged ${symbol}: ${reasons.map(item => item.label).join("; ")}.${complete ? "" : " Other checks remain unavailable."}` : complete ? "No configured anomaly conditions were met." : "The anomaly assessment is incomplete; missing checks remain unknown.";
  const dailyReturn = value("return1d");
  const opposingTrend = dailyReturn !== null && price !== null && sma20 !== null && sma50 !== null &&
    ((dailyReturn < 0 && price > sma20 && price > sma50) || (dailyReturn > 0 && price < sma20 && price < sma50));
  const connectedTrend = opposingTrend ? `Despite this session’s ${dailyReturn! > 0 ? "rise" : "decline"}, ${trendSummary.charAt(0).toLowerCase()}${trendSummary.slice(1)}` : trendSummary;
  const summary = [movement, priceRule?.status === "triggered" ? `The return met the ${priceRule.label} condition.` : "", volumeFlags.length ? volumeStatus : volumeRules.every(Boolean) ? "Neither volume condition was met." : "Volume checks are incomplete.", price !== null && sma20 !== null && sma50 !== null ? connectedTrend : "", volatilityRule?.status === "triggered" ? "Volatility is historically elevated under the configured rule." : "", "This describes historical evidence, not a prediction."].filter(Boolean).join(" ");
  return { asOf: metrics.asOf, summary,
    notice: freshness?.status === "stale" ? "Stored data is stale. This analysis describes the displayed session, not today’s market." : freshness?.status === "unavailable" ? "Data freshness is unavailable; this analysis uses only the displayed stored evidence." : freshness?.refreshFailed ? "The last refresh failed. This analysis uses the displayed stored session." : !dated ? "No completed session is available for analysis." : null,
    steps: [
      { category: "movement", headline: "What happened?", explanation: movement, evidence: evidence("return1d", value("return1d"), "return") },
      { category: "unusualness", headline: "Was the move unusual?", explanation: unusual, evidence: evidence("returnZScore", priceRule?.result.value, "z-score") },
      { category: "volume", headline: "Was trading activity unusual?", explanation: volume, evidence: [...evidence("relativeVolume", value("relativeVolume"), "ratio"), ...evidence("volumeZScore", volumeRules[1]?.result.value, "z-score")] },
      { category: "trend", headline: "What is the recent trend?", explanation: trend, evidence: [...evidence("return5d", value("return5d"), "return"), ...evidence("return20d", value("return20d"), "return"), ...evidence("sma20", sma20, "price"), ...evidence("sma50", sma50, "price")] },
      { category: "volatility", headline: "How volatile has it been?", explanation: volatility, evidence: [...evidence("volatility20d", value("volatility20d"), "volatility"), ...evidence("volatilityPercentile", volatilityRule?.result.value, "percentile")] },
      { category: "reasons", headline: "Why did QuantSignal flag it?", explanation: flags, evidence: reasons.flatMap(item => evidence(item.id, item.result.value, item.id === "relativeVolume" ? "ratio" : item.id === "volatilityPercentile" ? "percentile" : "z-score")) },
    ] };
}

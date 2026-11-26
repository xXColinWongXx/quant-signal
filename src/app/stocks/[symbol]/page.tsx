import { HistoricalContext } from "@/components/historical-context";
import { historicalContext } from "@/lib/historical-context";
import { MetricHelp } from "@/components/education/metric-help";

import { StockExplanation } from "@/components/education/stock-explanation";
import Link from "next/link";
import { DeviationRail, VolumeRail, PercentileRail } from "@/components/market/evidence-visuals";

import { sessionLabel } from "@/lib/session-label";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToWatchlist } from "@/components/watchlists/add-to-watchlist";
import { StockAnomalies } from "@/components/stock-anomalies";
import { calculateAnomalies } from "@/lib/anomalies";
import { ActivityEvidence } from "@/components/market/activity-evidence";
import { StockActivityMetrics } from "@/components/market/stock-activity-metrics";
import { StockMetrics } from "@/components/stock-metrics";
import { calculateMetrics } from "@/lib/metrics";
import { PriceChart } from "@/components/price-chart";
import { getStockPrices } from "@/lib/market-data/service";
import { dailyChange } from "@/lib/market-data/prices";
import { MarketDataNotice } from "@/components/market-data-notice";
import { isSupportedSymbol } from "@/lib/stocks/universe";
import { findStock } from "@/lib/stocks/catalog";

type Props = { params: Promise<{ symbol: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const stock = await findStock((await params).symbol);
  return { title: stock ? `${stock.symbol} — ${stock.name}` : "Stock not found" };
}

export default async function StockPage({ params }: Props) {
  const stock = await findStock((await params).symbol);
  if (!stock) {
    if (!isSupportedSymbol((await params).symbol)) notFound();
    return <section role="status"><h1 className="text-2xl font-semibold">Market data unavailable</h1><p className="mt-3">Reference data has not been loaded for this supported security.</p></section>;
  }

  const data = await getStockPrices(stock.symbol);
  const change = dailyChange(data.quote);
  const metrics = calculateMetrics(data.history, data.history.at(-1)?.date ?? null);
  const anomalies = calculateAnomalies(data.history, metrics.asOf);
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: data.currency });
  const signed = (value: number) => `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(2)}`;

  return (
    <div className="space-y-5">
      <header className="security-header">
      <div>

        <h1 className="text-3xl font-semibold tracking-tight">{stock.symbol}</h1>
        <p className="mt-2 text-slate-600">{stock.name}</p>
      </div>
      <section aria-label="Price quote" className="quote-block">
        <h2 className="text-sm font-medium text-slate-500">Latest daily close · {data.currency}</h2><MetricHelp id="price" label="About the close" />
        {data.quote ? (
          <div className="security-quote">
            <p className="price numeric">{money.format(data.quote.price)}</p>
            {change ? (
              <p className={`text-sm font-medium tabular-nums ${change.amount < 0 ? "text-red-700" : change.amount > 0 ? "text-teal-700" : "text-slate-600"}`}>
                {signed(change.amount)} {data.currency} ({signed(change.percent)}%) <span className="font-normal text-slate-500">1D</span>
              </p>
            ) : <p className="mt-3 text-sm text-slate-500">Daily change unavailable.</p>}
            <p className="w-full text-xs text-slate-500">Latest stored session · {sessionLabel(data.quote.asOf)}</p>
          </div>
        ) : <p className="mt-3 text-slate-600">No price data available for this security. Historical data has not been loaded yet.</p>}
      <MetricHelp id="dailyChange" label="About daily change" />
      </section>
      <div><AddToWatchlist key={stock.symbol} symbol={stock.symbol} /></div>
      </header>
      <MarketDataNotice freshness={data.freshness} contextSession={data.quote?.asOf} />
      <div className="security-workspace">
      <div className="analysis-primary">
      <PriceChart key={stock.symbol} history={data.history} symbol={stock.symbol} currency={data.currency} />
      <section className="stock-baselines" aria-label="Current observations against historical baselines"><h2>Current observation vs. its history</h2><DeviationRail after={anomalies.rules.find(rule=>rule.id==='returnZScore')?.result.value}/><VolumeRail value={metrics.relativeVolume.value}/><PercentileRail value={anomalies.rules.find(rule=>rule.id==='volatilityPercentile')?.result.value}/></section>
      <StockMetrics quote={data.quote} metrics={metrics} currency={data.currency} activity={<StockActivityMetrics snapshot={anomalies} volatility={metrics.volatility20d.value} relativeVolume={metrics.relativeVolume.value} />} />
      </div>
      <div className="analysis-sidebar"><StockExplanation symbol={stock.symbol} metrics={metrics} snapshot={anomalies} quote={data.quote} freshness={data.freshness} currency={data.currency} /><ActivityEvidence snapshot={anomalies} /></div>
      </div>

    <HistoricalContext report={historicalContext(data.history, metrics.asOf, { metrics, anomalies })} />
    <nav className="reference-links" aria-label="Analysis reference"><Link href="/learn#reading">Read the evidence</Link><Link href="/learn/glossary">Metric definitions</Link></nav>
      <details className="border-t border-slate-200 py-3 text-xs">
        <summary className="cursor-pointer font-medium text-teal-800">Activity calculation and rule details</summary>
        <div className="mt-4"><StockAnomalies snapshot={anomalies} /></div>
      </details>
    </div>
  );
}

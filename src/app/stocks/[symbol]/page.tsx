import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToWatchlist } from "@/components/watchlists/add-to-watchlist";
import { StockAnomalies, StockActivitySummary } from "@/components/stock-anomalies";
import { calculateAnomalies } from "@/lib/anomalies";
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
      <header className="panel flex flex-wrap items-start justify-between gap-5 p-5">
      <div>
        <p className="eyebrow">Understand / Stock analysis</p>
        <h1 className="text-3xl font-semibold tracking-tight">{stock.symbol}</h1>
        <p className="mt-2 text-slate-600">{stock.name}</p>
      </div>
      <section aria-label="Price quote" className="sm:ml-auto">
        <h2 className="text-sm font-medium text-slate-500">Latest daily close · {data.currency}</h2>
        {data.quote ? (
          <>
            <p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">{money.format(data.quote.price)}</p>
            {change ? (
              <p className={`mt-3 font-medium tabular-nums ${change.amount < 0 ? "text-red-700" : change.amount > 0 ? "text-teal-700" : "text-slate-600"}`}>
                {signed(change.amount)} USD ({signed(change.percent)}%) <span className="font-normal text-slate-500">vs. previous daily close</span>
              </p>
            ) : <p className="mt-3 text-sm text-slate-500">Daily change unavailable.</p>}
            <p className="mt-3 text-sm text-slate-500">Session date: {data.quote.asOf}</p>
          </>
        ) : <p className="mt-3 text-slate-600">No price data available for this security. Historical data has not been loaded yet.</p>}
      </section>
      <div><AddToWatchlist key={stock.symbol} symbol={stock.symbol} /></div>
      </header>
      <MarketDataNotice freshness={data.freshness} />
      <StockActivitySummary snapshot={anomalies} />
      <PriceChart key={stock.symbol} history={data.history} symbol={stock.symbol} currency={data.currency} />
      <StockMetrics metrics={metrics} currency={data.currency} activity={<StockActivityMetrics snapshot={anomalies} volatility={metrics.volatility20d.value} relativeVolume={metrics.relativeVolume.value} />} />
      {anomalies.status === "flagged" && <section className="panel p-5"><h2 className="text-lg font-semibold">Why this security was flagged</h2><ul className="mt-3 grid gap-3 md:grid-cols-2">{anomalies.reasons.map(reason => <li key={reason.id} className="border-l-2 border-amber-400 pl-3"><p className="font-medium">{reason.label}</p><p className="mt-1 text-sm text-slate-600">{reason.absolute ? "Absolute value of " : ""}{reason.result.value?.toFixed(2)} {reason.unit} ≥ {reason.threshold} {reason.unit}</p><p className="text-xs text-slate-500">{reason.baseline}</p></li>)}</ul></section>}
      <details className="rounded-2xl border border-slate-200 p-5">
        <summary className="cursor-pointer font-medium text-teal-800">Activity calculation and rule details</summary>
        <div className="mt-4"><StockAnomalies snapshot={anomalies} /></div>
      </details>
    </div>
  );
}

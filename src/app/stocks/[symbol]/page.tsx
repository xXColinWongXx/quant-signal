import { watchlistReturnHref } from "@/lib/watchlists/monitoring";
import { screenerReturnHref } from "@/lib/screener/exploration";
import { marketReturnHref } from "@/lib/unusual-activity/exploration";
import { HistoricalContext } from "@/components/historical-context";
import { historicalComparisons } from "@/lib/historical-context";
import { researchReturnHref, researchSelection } from "@/lib/historical-context/presentation";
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
import { ArchiveStatement } from "@/components/archive-state";
import { StockVolumeStudy } from "@/components/stock-volume-study";
import { getStockPrices } from "@/lib/market-data/service";
import { dailyChange } from "@/lib/market-data/prices";
import { directionClass } from "@/lib/semantic-colors";
import { MarketDataNotice } from "@/components/market-data-notice";
import { isSupportedSymbol } from "@/lib/stocks/universe";
import { findStock } from "@/lib/stocks/catalog";
import { loadSessionCatalog } from "@/lib/market-data/batch";
import { marketHref, isSessionDate, pricesAsOf, selectSession, stockHref } from "@/lib/market-data/sessions";

type Props = { params: Promise<{ symbol: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const stock = await findStock((await params).symbol);
  return { title: stock ? `${stock.symbol} — ${stock.name}` : "Stock not found" };
}

export default async function StockPage({ params, searchParams }: Props) {
  const stock = await findStock((await params).symbol);
  if (!stock) {
    if (!isSupportedSymbol((await params).symbol)) notFound();
    return <ArchiveStatement role="status" area="Stock analysis / Unavailable" title="Market data unavailable."><p>Reference data has not been loaded for this supported security.</p></ArchiveStatement>;
  }

  const query = await searchParams;
  const raw = query.date;
  // Return contexts are parsed from query data and rebuilt as local routes; they are never followed as URLs.
  const screenReturn = screenerReturnHref(query.screen);
  const screenContext = screenReturn && typeof query.screen === "string" ? query.screen : undefined;
  const watchReturn = watchlistReturnHref(query.watch);
  const watchContext = watchReturn && typeof query.watch === "string" ? query.watch : undefined;
  const marketReturnDate = typeof query.marketDate === "string" && isSessionDate(query.marketDate) ? query.marketDate : typeof raw === "string" ? raw : null;
  const stored = await getStockPrices(stock.symbol);
  const marketContext = typeof query.market === "string" ? query.market : undefined;
  const backToResearch = researchReturnHref(stock.symbol, query.research, marketContext, marketReturnDate, screenContext, watchContext);
  // A matched event's research return is the nearest origin; Watchlist and Screener returns ride along beneath it.
  const returns = [
    backToResearch && { label: "historical research", href: backToResearch, restores: "the original analysis cutoff and comparison" },
    watchReturn && { label: "Watchlists", href: watchReturn, restores: "your list, monitoring selection and sorting (membership remains current)" },
    screenReturn && { label: "Screener results", href: screenReturn, restores: "the original Screener conditions, sorting and analysis session" },
  ].filter(item => !!item);
  const returnOffers = <>{returns.map(item => <Link key={item.label} className="stage-link" href={item.href}>Back to {item.label}</Link>)}</>;
  let catalog: Awaited<ReturnType<typeof loadSessionCatalog>> | undefined;
  // A historical view is the same page over history truncated at the selected session. Nothing later is read.
  let historicalDate: string | null = null;
  if (raw !== undefined) {
    catalog = await loadSessionCatalog();
    const selection = selectSession(raw, catalog);
    if (selection.status !== "selected") return <ArchiveStatement role="status" area={`Stock analysis / ${stock.symbol}`} title="Session not available.">
      <p>{selection.status === "invalid" ? "The session date is not a calendar date in the form YYYY-MM-DD." : `${"date" in selection ? sessionLabel(selection.date) : "This date"} is not a selectable stored market session.`} No other session is substituted.</p>
      <div className="state-offers">{returnOffers}<Link className="stage-link" href={stockHref(stock.symbol)}>{stock.symbol} · latest stored session</Link></div>
    </ArchiveStatement>;
    if (!stored.history.some(point => point.date === selection.navigation.date)) return <ArchiveStatement role="status" area={`Stock analysis / ${stock.symbol}`} title="No observation on this session.">
      <p>{stock.symbol} has no stored observation on {sessionLabel(selection.navigation.date)}. An earlier session is not shown in its place.</p>
      <div className="state-offers">{returnOffers}<Link className="stage-link" href={query.market !== undefined ? marketReturnHref(query.market, selection.navigation.date) : marketHref(selection.navigation.date)}>Market · {sessionLabel(selection.navigation.date)}</Link><Link className="stage-link" href={stockHref(stock.symbol)}>{stock.symbol} · latest stored session</Link></div>
    </ArchiveStatement>;
    if (selection.navigation.historical) historicalDate = selection.navigation.date;
  }
  const data = historicalDate ? { ...pricesAsOf(stored, historicalDate), freshness: undefined } : stored;
  const change = dailyChange(data.quote);
  const metrics = calculateMetrics(data.history, data.history.at(-1)?.date ?? null);
  const anomalies = calculateAnomalies(data.history, metrics.asOf);
  const reports = historicalComparisons(data.history, metrics.asOf, { metrics, anomalies });
  if (reports.some(report => report.events.length)) catalog ??= await loadSessionCatalog();
  const researchQuery = new URLSearchParams();
  for (const key of ["condition", "horizon", "order"]) if (typeof query[key] === "string") researchQuery.set(key, query[key]);
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: data.currency });
  const signed = (value: number) => `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(2)}`;

  const flagged = anomalies.status === "flagged" && anomalies.asOf === metrics.asOf;
  return (
    <div className="stock-page archive-page">
      <section className="stock-opening" aria-labelledby="stock-heading">
        <header className="stock-dateline">
          <span>Stock analysis / {stock.name}</span>
          <span>{metrics.asOf ? <>{historicalDate ? "Historical session" : "Latest stored session"} · <time dateTime={metrics.asOf}>{sessionLabel(metrics.asOf)}</time></> : "No stored session"} · Daily / EOD · {data.currency}</span>
          <div className="stock-save"><AddToWatchlist key={stock.symbol} symbol={stock.symbol} historical={!!historicalDate} /></div>
        </header>
        <div className="security-header">
          <div className="stock-identity">
            <h1 id="stock-heading">{stock.symbol}</h1>
            <p>{stock.name}</p>
          </div>
          <section aria-label="Price quote" className="quote-block">
            <h2>{historicalDate ? "Daily close" : "Latest daily close"} · {data.currency}</h2>
            {data.quote ? (
              <div className="security-quote">
                <p className="price numeric">{money.format(data.quote.price)}</p>
                {change ? (
                  <p className={`quote-change numeric ${directionClass(change.amount)}`}>
                    {signed(change.amount)} {data.currency} ({signed(change.percent)}%) <span>1D</span>
                  </p>
                ) : <p className="quote-change">Daily change unavailable.</p>}
                <p className="quote-session">{historicalDate ? "Historical session" : "Latest stored session"} · {sessionLabel(data.quote.asOf)}</p>
              </div>
            ) : <p className="quote-change">No price data available for this security. Historical data has not been loaded yet.</p>}
            <div className="quote-help"><MetricHelp id="price" label="About the close" /><MetricHelp id="dailyChange" label="About daily change" /></div>
          </section>
        </div>
        <div className="stock-status">
          <p data-flagged={flagged}>{flagged ? <>◆ {anomalies.reasons.map(reason => reason.label).join(" / ")}</> : anomalies.status === "not_flagged" ? `No configured condition met in ${historicalDate ? "this" : "the latest"} session` : anomalies.status === "incomplete" ? "No configured condition met · some checks unavailable" : "Activity assessment unavailable"}</p>
          <a href="#activity-evidence-title">View anomaly checks <span aria-hidden="true">↓</span></a>
        </div>
        <StockVolumeStudy history={data.history} relativeVolume={metrics.relativeVolume.value} />
      </section>
      <div className="stock-sheet">
      {returns.length > 0 && <p className="historical-notice">{returns.map(item => <Link key={item.label} href={item.href}>← Back to {item.label}</Link>)}<span>{returns.length === 1 && !backToResearch ? `${returns[0].restores[0].toUpperCase()}${returns[0].restores.slice(1)}.` : `Return to ${returns.map(item => item.restores).join(", or to ")}.`}</span></p>}
      <nav className="stock-section-nav" aria-label="Stock research sections"><a href="#price-history">Price &amp; volume</a><a href="#stock-metrics-heading">Quantitative context</a><a href="#stock-explanation-heading">Guided analysis</a><a href="#historical-context">Similar past events</a></nav>
      {query.market !== undefined && !historicalDate && <p className="historical-notice"><Link href={marketReturnHref(query.market, marketReturnDate)}>Back to Market results</Link></p>}
      {historicalDate ? <aside className="historical-notice" aria-label="Historical session">
        <p><strong>Historical view · {sessionLabel(historicalDate)}.</strong> Prices, metrics, rules and similar past events use only observations stored through this session. Later sessions are not shown or used.</p>
        <p><Link href={query.market !== undefined ? marketReturnHref(query.market, marketReturnDate) : marketHref(historicalDate)}>Back to Market · {sessionLabel(query.market !== undefined ? marketReturnDate : historicalDate)}</Link><Link href={stockHref(stock.symbol)}>{stock.symbol} · latest stored session</Link></p>
      </aside> : <MarketDataNotice freshness={data.freshness} contextSession={data.quote?.asOf} />}
      <div className="security-workspace">
      <div className="analysis-primary">
      <PriceChart key={`${stock.symbol}:${metrics.asOf}`} history={data.history} symbol={stock.symbol} currency={data.currency} marketContext={marketContext} marketReturnDate={marketReturnDate} researchContext={backToResearch && typeof query.research === "string" ? query.research : undefined} screenContext={screenContext} watchContext={watchContext} />
      <section className="stock-baselines" aria-label="Current observations against historical baselines"><h2>Current observation vs. its history</h2><DeviationRail after={anomalies.rules.find(rule=>rule.id==='returnZScore')?.result.value}/><VolumeRail value={metrics.relativeVolume.value}/><PercentileRail value={anomalies.rules.find(rule=>rule.id==='volatilityPercentile')?.result.value}/></section>
      <StockMetrics quote={data.quote} metrics={metrics} currency={data.currency} activity={<StockActivityMetrics snapshot={anomalies} volatility={metrics.volatility20d.value} relativeVolume={metrics.relativeVolume.value} />} />
      </div>
      <div className="analysis-sidebar"><StockExplanation symbol={stock.symbol} metrics={metrics} snapshot={anomalies} quote={data.quote} freshness={data.freshness} currency={data.currency} /><ActivityEvidence snapshot={anomalies} /></div>
      </div>

    <HistoricalContext key={`${stock.symbol}:${metrics.asOf}`} report={reports[0]} reports={reports} pointInTime={!!historicalDate} symbol={stock.symbol} initial={researchSelection(researchQuery)} market={marketContext} marketDate={marketReturnDate} screen={screenContext} watch={watchContext} supported={catalog ? new Set(catalog.supported) : undefined} />
    <nav className="reference-links" aria-label="Analysis reference"><Link href="/learn#reading">How to read these metrics</Link><Link href="/learn/glossary">Metric definitions</Link></nav>
      <details className="stock-diagnostics">
        <summary>Activity calculation and rule details</summary>
        <div className="mt-4"><StockAnomalies snapshot={anomalies} /></div>
      </details>
      </div>
    </div>
  );
}

"use client";

import { MetricHelp } from "@/components/education/metric-help";

import { useEffect, useRef, useState } from "react";
import type { IChartApi, ISeriesApi, Time } from "lightweight-charts";
import { chartWindow, chartSeries, type ChartRange } from "@/lib/market-data/chart-view";
import type { PricePoint } from "@/lib/market-data/prices";
import { directionColors } from "@/lib/semantic-colors";

export function PriceChart({ history, symbol, currency = "USD" }: { history: PricePoint[]; symbol: string; currency?: string }) {
  const [range, setRange] = useState<ChartRange>("3M");
  const [style, setStyle] = useState<"line" | "candles">("line");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Line" | "Candlestick"> | null>(null);
  const window = chartWindow(history, range);
  const selected = window.find(point => point.date === selectedDate) ?? window.at(-1);
  const available = window.filter(point => point.close !== null).length;
  const candlesAvailable = window.some(point => point.open != null && point.high != null && point.low != null && point.close != null);

  useEffect(() => {
    if (!host.current || available < 2) return;
    let cancelled = false;
    let chart: IChartApi | undefined;
    void import("lightweight-charts").then(({ createChart, LineSeries, CandlestickSeries, HistogramSeries, ColorType, CrosshairMode }) => {
      if (cancelled || !host.current) return;
      chart = createChart(host.current, {
        autoSize: true,
        layout: { background: { type: ColorType.Solid, color: "#f2f2ef" }, textColor: "#555555", fontSize: 13, attributionLogo: true },
        grid: { vertLines: { visible: false }, horzLines: { color: "#dcdcd8" } },
        rightPriceScale: { borderColor: "#c8c8c8", scaleMargins: { top: .12, bottom: .08 } },
        timeScale: { borderColor: "#c8c8c8", timeVisible: false, rightOffset: 1, lockVisibleTimeRangeOnResize: true },
        crosshair: { mode: CrosshairMode.Normal, vertLine: { color: "#777777", labelBackgroundColor: "#111111" }, horzLine: { color: "#777777", labelBackgroundColor: "#111111" } },
        handleScroll: { mouseWheel: false, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
        handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
        localization: { locale: "en-US" },
      });
      const points = chartWindow(history, range);
      const data = chartSeries(points);
      const series = style === "candles" ? chart.addSeries(CandlestickSeries, { upColor: "#f2f2ef", downColor: directionColors.paper.down, borderUpColor: directionColors.paper.up, borderDownColor: directionColors.paper.down, wickUpColor: directionColors.paper.up, wickDownColor: directionColors.paper.down, borderVisible: true, priceLineColor: "#111111" }) : chart.addSeries(LineSeries, { color: "#111111", lineWidth: 2, priceLineVisible: true, crosshairMarkerRadius: 4 });
      series.setData(style === "candles" ? data.candles : data.line);
      if (data.volume.some(point => "value" in point)) {
        const volume = chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceLineVisible: false, lastValueVisible: false }, 1);
        volume.setData(data.volume);
        chart.panes()[1].setHeight(70);
      }
      chart.timeScale().fitContent();
      chart.subscribeCrosshairMove(event => {
        if (!event.time) { setSelectedDate(null); return; }
        const time = event.time;
        const date = typeof time === "object" ? `${time.year}-${String(time.month).padStart(2, "0")}-${String(time.day).padStart(2, "0")}` : String(time);
        setSelectedDate(date);
      });
      chartRef.current = chart;
      seriesRef.current = series;
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; chart?.remove(); chartRef.current = null; seriesRef.current = null; };
  }, [history, range, style, available]);

  function inspect(key: string) {
    if (!window.length) return;
    const current = selectedDate ? window.findIndex(p => p.date === selectedDate) : window.length - 1;
    const index = key === "Home" ? 0 : key === "End" ? window.length - 1 : Math.max(0, Math.min(window.length - 1, current + (key === "ArrowLeft" ? -1 : 1)));
    const point = window[index]; setSelectedDate(point.date);
    if (point.close !== null && seriesRef.current) chartRef.current?.setCrosshairPosition(point.close, point.date as Time, seriesRef.current);
    else chartRef.current?.clearCrosshairPosition();
  }
  const price = (value: number | null | undefined) => value == null ? "—" : value.toFixed(2);
  return <section aria-label={`${symbol} price history`} className="panel overflow-hidden">
    <div className="chart-toolbar"><div><h2 className="text-sm font-semibold">Price history <span className="ml-2 text-xs font-normal text-slate-500">{currency} · daily</span></h2></div>
      <div className="chart-tabs" role="group" aria-label="Chart presentation"><button aria-pressed={style === "line"} onClick={() => setStyle("line")}>Line</button><button disabled={!candlesAvailable} aria-pressed={style === "candles"} onClick={() => setStyle("candles")} className="disabled:opacity-40">Candles</button></div>
      <div role="group" aria-label="Chart timeframe" className="chart-tabs">{(["1M", "3M", "6M", "YTD", "1Y", "ALL"] as const).map(value => <button key={value} aria-pressed={range === value} onClick={() => { setRange(value); setSelectedDate(null); if (!chartWindow(history, value).some(point => point.open != null && point.high != null && point.low != null && point.close != null)) setStyle("line"); }}>{value}</button>)}</div>
    </div>
    <div className="chart-readout" aria-live="off"><span>{selected?.date ?? "No session"}</span><span>O {price(selected?.open)}</span><span>H {price(selected?.high)}</span><span>L {price(selected?.low)}</span><span className="text-teal-800">C {price(selected?.close)}</span><span>Vol {selected?.volume == null ? "—" : new Intl.NumberFormat("en-US", { notation: "compact" }).format(selected.volume)}</span></div>
    {available < 2 ? <p role="status" className="p-10 text-slate-500">Not enough price history to draw a chart for this period.</p> : failed ? <p role="alert" className="p-8">Chart could not load. The price data table below remains available.</p> : <div ref={host} className="chart-stage" role="group" aria-label={`${symbol} interactive daily price chart. Use left and right arrows to inspect sessions; Home and End move to the first and last session.`} tabIndex={0} onKeyDown={event => { if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) { event.preventDefault(); inspect(event.key); } }} />}
    <p className="sr-only" role="status">{selected?.date}: {selected?.close == null ? "Close unavailable" : `close ${price(selected.close)} ${currency}`}</p>
    {available !== window.length && <p className="px-4 text-xs text-amber-800">Some closes are missing; inspect the data table for unavailable sessions.</p>}
    {style === "candles" && window.some(point => point.open == null || point.high == null || point.low == null) && <p className="px-4 text-xs text-amber-800">Some OHLC values are missing; those candles are unavailable.</p>}
    <div className="chart-foot"><div className="flex flex-wrap justify-between gap-2"><span>{window.length} daily observations · Drag to pan · Scroll to zoom · Arrow keys to inspect</span><span>Missing observations stay unavailable</span></div><p className="chart-key">{style === "candles" ? "Candles and volume" : "Volume bars"}: green when a session closed at or above its open, red when it closed below. The 1D return compares with the previous close, so the two can differ.</p>
      <details className="mt-2"><summary className="w-fit text-teal-800">View price data</summary><div className="max-h-60 overflow-auto" tabIndex={0} role="region" aria-label={`${symbol} price observations`}><table className="data-table w-full"><caption className="sr-only">{symbol} daily prices for {range}</caption><thead><tr><th scope="col">Date</th><th scope="col"><MetricHelp id="price" label={`Close (${currency})`} /></th><th scope="col"><MetricHelp id="volume" /></th></tr></thead><tbody>{window.map(point => <tr key={point.date}><th scope="row" className="text-left font-normal">{point.date}</th><td>{price(point.close)}</td><td>{point.volume?.toLocaleString("en-US") ?? "Unavailable"}</td></tr>)}</tbody></table></div></details>
      <p className="mt-2 text-[10px]">TradingView Lightweight Charts™ · Copyright (с) 2025 TradingView, Inc. <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" className="underline">TradingView</a></p>
    </div>
  </section>;
}

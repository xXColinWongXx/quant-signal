"use client";

import Link from 'next/link';
import { MetricHelp } from '@/components/education/metric-help';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { IChartApi, ISeriesApi, ISeriesMarkersPluginApi, Time } from 'lightweight-charts';
import { chartWindow, chartSeries, chartMovingAverage, chartObservation, validCandle, validChartPrice, type ChartRange } from '@/lib/market-data/chart-view';
import type { PricePoint } from '@/lib/market-data/prices';
import { directionClass, directionColors } from '@/lib/semantic-colors';
import { formatActivityValue as format, unavailableMessage } from '@/lib/unusual-activity/formatting';
import { explorationParams, readExploration } from '@/lib/unusual-activity/exploration';

type ChartHandles = { chart: IChartApi; line: ISeriesApi<'Line'>; candles: ISeriesApi<'Candlestick'>; volume: ISeriesApi<'Histogram'>; sma20: ISeriesApi<'Line'>; sma50: ISeriesApi<'Line'>; lineMarker: ISeriesMarkersPluginApi<Time>; candleMarker: ISeriesMarkersPluginApi<Time> };
const price = (value: number | null | undefined) => validChartPrice(value) ? value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : 'Unavailable';
const volume = (value: number | null | undefined) => value != null && Number.isFinite(value) && value >= 0 ? value.toLocaleString('en-US') : 'Unavailable';
const dateOf = (time: Time | undefined) => time === undefined ? null : typeof time === 'object' ? `${time.year}-${String(time.month).padStart(2,'0')}-${String(time.day).padStart(2,'0')}` : String(time);

export function PriceChart({ history, symbol, currency = 'USD', marketContext, marketReturnDate, researchContext, screenContext, watchContext }: { history: PricePoint[]; symbol: string; currency?: string; marketContext?: string; marketReturnDate?: string | null; researchContext?: string; screenContext?: string; watchContext?: string }) {
  const [range, setRange] = useState<ChartRange>('3M');
  const [style, setStyle] = useState<'line' | 'candles'>('line');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [overlay20, setOverlay20] = useState(false), [overlay50, setOverlay50] = useState(false);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const handles = useRef<ChartHandles | null>(null);
  const pinnedRef = useRef<string | null>(null);
  const frame = useRef<number | null>(null);
  const points = useMemo(() => chartWindow(history, range), [history, range]);
  const selected = points.find(point => point.date === selectedDate) ?? points.at(-1);
  const available = points.filter(point => validChartPrice(point.close)).length;
  const canDraw = history.filter(point => validChartPrice(point.close)).length >= 2;
  const candlesAvailable = points.some(validCandle);
  const evidence = useMemo(() => selected ? chartObservation(history, selected.date) : null, [history, selected]);
  const sma20 = useMemo(() => overlay20 ? chartMovingAverage(history, points, 20) : [], [history, points, overlay20]);
  const sma50 = useMemo(() => overlay50 ? chartMovingAverage(history, points, 50) : [], [history, points, overlay50]);

  // Create one chart per mounted security. Range and display controls update it below.
  useEffect(() => {
    if (!host.current || !canDraw) return;
    let cancelled = false;
    let chart: IChartApi | undefined;
    void import('lightweight-charts').then(({ createChart, LineSeries, CandlestickSeries, HistogramSeries, ColorType, CrosshairMode, LineStyle, createSeriesMarkers }) => {
      if (cancelled || !host.current) return;
      chart = createChart(host.current, {
        autoSize:true, layout:{background:{type:ColorType.Solid,color:'#f2f2ef'},textColor:'#555555',fontSize:13,attributionLogo:true},
        grid:{vertLines:{visible:false},horzLines:{color:'#dcdcd8'}},
        rightPriceScale:{borderColor:'#c8c8c8',scaleMargins:{top:.12,bottom:.08}},
        timeScale:{borderColor:'#c8c8c8',timeVisible:false,rightOffset:1,lockVisibleTimeRangeOnResize:true},
        crosshair:{mode:CrosshairMode.Magnet,vertLine:{color:'#777777',labelBackgroundColor:'#111111'},horzLine:{color:'#777777',labelBackgroundColor:'#111111'}},
        handleScroll:{mouseWheel:false,pressedMouseMove:true,horzTouchDrag:true,vertTouchDrag:false},
        handleScale:{mouseWheel:true,pinch:true,axisPressedMouseMove:true},localization:{locale:'en-US'},
      });
      const line = chart.addSeries(LineSeries,{color:'#111111',lineWidth:2,priceLineVisible:false,lastValueVisible:false,crosshairMarkerRadius:4});
      const candles = chart.addSeries(CandlestickSeries,{visible:false,upColor:'#f2f2ef',downColor:directionColors.paper.down,borderUpColor:directionColors.paper.up,borderDownColor:directionColors.paper.down,wickUpColor:directionColors.paper.up,wickDownColor:directionColors.paper.down,borderVisible:true,priceLineVisible:false,lastValueVisible:false});
      const volumeSeries = chart.addSeries(HistogramSeries,{priceFormat:{type:'volume'},priceLineVisible:false,lastValueVisible:false},1);
      chart.panes()[1].setHeight(80);
      const average = (title:string,lineStyle:number) => chart!.addSeries(LineSeries,{title,color:'#777777',lineWidth:1,lineStyle,visible:false,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false});
      handles.current = {chart,line,candles,volume:volumeSeries,sma20:average('SMA20',LineStyle.Dashed),sma50:average('SMA50',LineStyle.Dotted),lineMarker:createSeriesMarkers(line,[]),candleMarker:createSeriesMarkers(candles,[])};
      chart.subscribeCrosshairMove(event => {
        if (pinnedRef.current) return;
        const date = dateOf(event.time);
        // Retain the last inspected session on pointer exit; do not flash back to latest.
        if (!date) return;
        if (frame.current !== null) cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => { frame.current = null; if (!pinnedRef.current) setSelectedDate(date); });
      });
      chart.subscribeClick(event => {
        const date = dateOf(event.time);
        if (!date) return;
        pinnedRef.current = date; setPinned(date); setSelectedDate(date);
      });
      setReady(true);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled=true; if (frame.current !== null) cancelAnimationFrame(frame.current); chart?.remove(); handles.current=null; };
  }, [canDraw]);

  useEffect(() => {
    const api = handles.current;
    if (!api || !ready) return;
    const data = chartSeries(points);
    api.line.setData(data.line); api.candles.setData(data.candles); api.volume.setData(data.volume);
    api.chart.timeScale().fitContent();
  }, [points, ready]);
  useEffect(() => {
    const api = handles.current;
    if (!api || !ready) return;
    api.line.applyOptions({visible:style==='line'}); api.candles.applyOptions({visible:style==='candles'});
    api.sma20.setData(sma20); api.sma50.setData(sma50);
    api.sma20.applyOptions({visible:overlay20}); api.sma50.applyOptions({visible:overlay50});
  }, [style, sma20, sma50, overlay20, overlay50, ready]);
  useEffect(() => {
    const api = handles.current;
    if (!api || !ready) return;
    // Exact-date markers own pinned/keyboard selection. Never feed programmatic
    // crosshair callbacks back into React selection (which could select a neighbour).
    api.chart.applyOptions({crosshair:{mode:pinned ? 2 : 1}});
    const markers = pinned && selected && validChartPrice(selected.close) ? [{time:selected.date as Time,position:'inBar' as const,shape:'circle' as const,color:'#111111',size:.45}] : [];
    api.lineMarker.setMarkers(style==='line' ? markers : []); api.candleMarker.setMarkers(style==='candles' ? markers : []);
  }, [pinned, selected, style, ready]);

  function pin(date: string) { pinnedRef.current=date; setPinned(date); setSelectedDate(date); }
  function resume() { pinnedRef.current=null; setPinned(null); }
  function inspect(key: string) {
    if (!points.length) return;
    const current = Math.max(0, points.findIndex(point => point.date === selected?.date));
    const index = key==='Home' ? 0 : key==='End' ? points.length-1 : Math.max(0,Math.min(points.length-1,current+(key==='ArrowLeft'?-1:1)));
    pin(points[index].date);
  }
  const analysisParams = new URLSearchParams({date:selected?.date ?? ''});
  if (researchContext) analysisParams.set('research', researchContext);
  if (screenContext !== undefined) analysisParams.set('screen',screenContext);
  if (watchContext !== undefined) analysisParams.set('watch',watchContext);
  if (marketContext !== undefined && marketReturnDate) analysisParams.set('marketDate', marketReturnDate);
  if (marketContext !== undefined) analysisParams.set('market',explorationParams(readExploration(new URLSearchParams(marketContext))).toString());
  return <section id="price-history" aria-label={`${symbol} price history`} className="panel overflow-hidden stock-chart">
    <div className="chart-toolbar"><h2 className="text-sm font-semibold">Price history <span className="ml-2 text-xs font-normal text-slate-500">{currency} · daily</span></h2>
      <div className="chart-tabs" role="group" aria-label="Chart presentation"><button aria-pressed={style==='line'} onClick={()=>setStyle('line')}>Line</button><button disabled={!candlesAvailable} aria-pressed={style==='candles'} onClick={()=>setStyle('candles')}>Candles</button></div>
      <div role="group" aria-label="Chart timeframe" className="chart-tabs">{(['1M','3M','6M','YTD','1Y','ALL'] as const).map(value=><button key={value} aria-pressed={range===value} onClick={()=>{const next=chartWindow(history,value); setRange(value); if(!pinned || !next.some(point=>point.date===pinned)){resume();setSelectedDate(null);} if(!next.some(validCandle))setStyle('line');}}>{value}</button>)}</div>
    </div>
    <div className="chart-options"><div role="group" aria-label="Moving average overlays" className="chart-tabs"><button aria-pressed={overlay20} onClick={()=>setOverlay20(!overlay20)}>SMA20 · dashed</button><button aria-pressed={overlay50} onClick={()=>setOverlay50(!overlay50)}>SMA50 · dotted</button></div><button onClick={()=>{handles.current?.chart.timeScale().fitContent();handles.current?.chart.priceScale('right').applyOptions({autoScale:true});}}>Reset zoom</button></div>
    <p className="chart-analysis-date">Page analysis: {history.at(-1)?.date ?? 'Unavailable'}. Inspecting the chart does not change the page’s metrics or historical outcomes.</p>
    <div className="chart-readout" aria-live="off"><span>{pinned ? 'Pinned' : 'Inspecting'} · {selected?.date ?? 'No session'}</span><span>O {price(selected?.open)}</span><span>H {price(selected?.high)}</span><span>L {price(selected?.low)}</span><span>{validChartPrice(selected?.close) ? `Close ${price(selected.close)}` : "Close unavailable"}</span><span>Volume {volume(selected?.volume)} shares</span></div>
    <div ref={host} hidden={available<2 || failed} className="chart-stage" role="group" aria-label={`${symbol} interactive daily price chart. Use left and right arrows to inspect sessions; Home and End move to the first and last session.`} tabIndex={0} onKeyDown={event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();inspect(event.key);}if(event.key==='Escape')resume();}} />
    {available<2 ? <p role="status" className="p-10 text-slate-500">Not enough price history to draw a chart for this period.</p> : failed ? <p role="alert" className="p-8">Chart could not load. The price data table below remains available.</p> : !ready && <p role="status">Loading interactive chart…</p>}
    <div className="chart-inspector"><label>Inspect session<select aria-label="Inspect chart session" value={selected?.date ?? ''} disabled={!points.length} onChange={event=>pin(event.target.value)}>{points.map(point=><option key={point.date} value={point.date}>{point.date}</option>)}</select></label><button disabled={!selected || selected.date===points[0]?.date} onClick={()=>inspect('ArrowLeft')}>← Earlier</button><button disabled={!selected || selected.date===points.at(-1)?.date} onClick={()=>inspect('ArrowRight')}>Later →</button><button disabled={!pinned} onClick={resume}>Resume hover</button></div>
    <p className="sr-only" role="status">{pinned ? `${selected?.date}: close ${price(selected?.close)} ${currency}; volume ${volume(selected?.volume)} shares.` : ''}</p>
    {evidence && <div className="chart-observation"><p><strong>{selected?.date}</strong> · Inspected observation</p><dl><div><dt>1D return</dt><dd className={directionClass(evidence.dailyReturn.value)}>{format(evidence.dailyReturn.value,'return')}</dd></div><div><dt>Prior 20-session mean volume</dt><dd>{volume(evidence.volumeBaseline.value)} shares</dd></div><div><dt>Relative volume</dt><dd>{format(evidence.relativeVolume.value,'ratio')}</dd></div>{overlay20 && <div><dt>SMA20</dt><dd>{price(evidence.sma20.value)}</dd></div>}{overlay50 && <div><dt>SMA50</dt><dd>{price(evidence.sma50.value)}</dd></div>}</dl>{evidence.relativeVolume.reason && <p>{unavailableMessage(evidence.relativeVolume.reason)}</p>}<p>Volume’s baseline excludes the inspected session. Moving averages include it and use full prior history, regardless of chart range.</p>{selected && selected.date!==history.at(-1)?.date && <Link href={`/stocks/${encodeURIComponent(symbol)}?${analysisParams}#price-history`}>Analyze {selected.date} as of this session →</Link>}</div>}
    {available!==points.length && <p className="text-xs">Some closes are missing or invalid; inspect the data table for unavailable sessions.</p>}
    {style==='candles' && points.some(point=>!validCandle(point)) && <p className="text-xs">Some OHLC values are missing or invalid; those candles are unavailable.</p>}
    <div className="chart-foot"><p>{points.length} daily observations · Drag to pan · Scroll or pinch to zoom · Click/tap to pin · Arrow keys to inspect · Escape to resume hover</p><p className="chart-key">{style==='candles'?'Candles and volume':'Volume bars'}: green when a session closed at or above its open, red when it closed below. The 1D return compares with the previous close, so the two can differ. Missing observations stay unavailable.</p>
      <details className="mt-2"><summary className="w-fit">View price data</summary><div className="max-h-60 overflow-auto" tabIndex={0} role="region" aria-label={`${symbol} price observations`}><table className="data-table w-full"><caption className="sr-only">{symbol} daily prices for {range}</caption><thead><tr><th scope="col">Session</th><th scope="col"><MetricHelp id="price" label={`Close (${currency})`} /></th><th scope="col"><MetricHelp id="volume" /></th></tr></thead><tbody>{points.map(point=><tr key={point.date} aria-selected={pinned===point.date}><th scope="row"><button onClick={()=>pin(point.date)} aria-label={`Inspect ${point.date}`}>{point.date}</button></th><td>{price(point.close)}</td><td>{volume(point.volume)}</td></tr>)}</tbody></table></div></details>
      <p className="mt-2">TradingView Lightweight Charts™ · Copyright (с) 2025 TradingView, Inc. <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" className="underline">TradingView</a></p>
    </div>
  </section>;
}

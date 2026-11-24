import type { PricePoint } from "@/lib/market-data/prices";

export function Sparkline({ history = [], symbol, stretch = false }: { history?: PricePoint[]; symbol: string; stretch?: boolean }) {
  if (history.length < 2 || history.some(point => point.close === null || !Number.isFinite(point.close))) return <span className="text-xs text-slate-500">Price preview unavailable</span>;
  const values = history.map(point => point.close!);
  const low = Math.min(...values), high = Math.max(...values);
  const start = Date.parse(history[0].date), duration = Date.parse(history.at(-1)!.date) - start;
  const line = history.map(point => `${4 + (duration ? (Date.parse(point.date) - start) / duration : 0) * 112},${high === low ? 20 : 36 - (point.close! - low) / (high - low) * 32}`).join(" ");
  return <svg viewBox="0 0 120 40" preserveAspectRatio={stretch ? "none" : "xMidYMid meet"} role="img" aria-label={`${symbol} closing-price preview, ${history[0].date} to ${history.at(-1)!.date}; ${values[0].toFixed(2)} to ${values.at(-1)!.toFixed(2)}. Independent price scale.`} className="h-10 w-28 shrink-0 text-slate-500"><polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></svg>;
}

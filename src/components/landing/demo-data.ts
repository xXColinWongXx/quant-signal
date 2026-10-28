import { relativeVolume } from "@/lib/metrics/relative-volume";

/** Synthetic teaching data, never used by the market workspace or anomaly engine. */
export const priorVolumes = [40, 60, 48, 52, 35, 65, 42, 58, 45, 55, 38, 62, 47, 53, 43, 57, 46, 54, 41, 59];
const dates = ["01", "02", "05", "06", "07", "08", "09", "12", "13", "14", "15", "16", "19", "20", "21", "22", "23", "26", "27", "28", "29"].map(day => `2026-01-${day}`);
export function demoRelativeVolume(currentMillions: number) {
  return relativeVolume([...priorVolumes, currentMillions].map((volume, index) => ({ date: dates[index], close: 100, volume: volume * 1_000_000 })), dates[20]).value;
}
export const sampleStocks = [
  { symbol: "NVDA", name: "NVIDIA", dailyReturn: 3.2, volume: 2.4, current: 120, baseline: 50 },
  { symbol: "AAPL", name: "Apple", dailyReturn: -2.1, volume: 1.6, current: 80, baseline: 50 },
  { symbol: "MSFT", name: "Microsoft", dailyReturn: 1.4, volume: 1.2, current: 36, baseline: 30 },
  { symbol: "AMD", name: "Advanced Micro Devices", dailyReturn: 5.1, volume: 3.1, current: 93, baseline: 30 },
  { symbol: "JPM", name: "JPMorgan Chase", dailyReturn: -1.3, volume: 2.2, current: 22, baseline: 10 },
  { symbol: "KO", name: "Coca-Cola", dailyReturn: .3, volume: .8, current: 12, baseline: 15 },
];
export const signedReturn = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;

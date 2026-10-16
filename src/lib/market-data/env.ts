import { MarketDataError } from "./types.ts";
export function getMarketDataKey(): string {
  const key = process.env.TWELVE_DATA_API_KEY?.trim();
  if (!key) throw new MarketDataError("configuration");
  return key;
}

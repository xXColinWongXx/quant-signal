export type StockReference = {
  symbol: string;
  name: string;
  providerSymbol: string;
  exchange: string;
  mic: string;
  currency: string;
  timezone: string;
};
/** Provider-neutral completed daily bar. Null means missing, never zero-filled. */
export type DailyBar = {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
};
export type MarketDataProvider = {
  reference(symbol: string): Promise<StockReference>;
  history(reference: StockReference, start: string, end: string): Promise<DailyBar[]>;
};
export class MarketDataError extends Error {
  readonly code: "configuration" | "network" | "rate_limit" | "access" | "invalid_data" | "unavailable";
  constructor(code: MarketDataError["code"]) {
    super(`Market data ${code.replaceAll("_", " ")}.`);
    this.name = "MarketDataError";
    this.code = code;
  }
}

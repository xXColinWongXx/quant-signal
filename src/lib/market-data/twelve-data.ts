import { MarketDataError, type DailyBar, type MarketDataProvider, type StockReference } from "./types.ts";

type Json = Record<string, unknown>;
function object(value: unknown): Json {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new MarketDataError("invalid_data");
  return value as Json;
}
function string(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new MarketDataError("invalid_data");
  return value.trim();
}
export function validDate(value: unknown): string {
  const date = string(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) throw new MarketDataError("invalid_data");
  return date;
}
function number(value: unknown, volume = false): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" && typeof value !== "number") throw new MarketDataError("invalid_data");
  if (typeof value === "string" && !/^\d+(?:\.\d+)?$/.test(value)) throw new MarketDataError("invalid_data");
  const result = Number(value);
  if (!Number.isFinite(result) || (volume ? result < 0 || !Number.isSafeInteger(result) : result <= 0)) throw new MarketDataError("invalid_data");
  return result;
}
export function normalizeBars(values: unknown, start: string, end: string): DailyBar[] {
  if (!Array.isArray(values)) throw new MarketDataError("invalid_data");
  const seen = new Set<string>();
  return values.map((raw) => {
    const row = object(raw);
    const date = validDate(row.datetime);
    if (seen.has(date) || date < start || date > end) throw new MarketDataError("invalid_data");
    seen.add(date);
    const bar = { date, open: number(row.open), high: number(row.high), low: number(row.low), close: number(row.close), volume: number(row.volume, true) };
    if (bar.high !== null && bar.low !== null && bar.high < bar.low) throw new MarketDataError("invalid_data");
    for (const price of [bar.open, bar.close]) if (price !== null && ((bar.high !== null && price > bar.high) || (bar.low !== null && price < bar.low))) throw new MarketDataError("invalid_data");
    return bar;
  }).sort((a, b) => a.date.localeCompare(b.date));
}
/** Credentials and response formats stay inside this adapter. Do not log request URLs. */
export function twelveData(key: string, request: typeof fetch = fetch, beforeRequest: () => Promise<void> = async () => {}): MarketDataProvider {
  async function get(endpoint: string, params: Record<string, string>): Promise<Json> {
    if (!key.trim()) throw new MarketDataError("configuration");
    const url = new URL(`https://api.twelvedata.com/${endpoint}`);
    for (const [name, value] of Object.entries({ ...params, apikey: key })) url.searchParams.set(name, value);
    await beforeRequest();
    let response: Response;
    try { response = await request(url, { signal: AbortSignal.timeout(20000), cache: "no-store" }); }
    catch { throw new MarketDataError("network"); }
    let data: Json;
    try { data = object(await response.json()); } catch { throw new MarketDataError("invalid_data"); }
    const code = Number(data.code ?? response.status);
    if (code === 429) throw new MarketDataError("rate_limit");
    if (code === 401 || code === 403) throw new MarketDataError("access");
    if (!response.ok || data.status === "error") throw new MarketDataError("unavailable");
    return data;
  }
  return {
    async reference(symbol) {
      const data = await get("symbol_search", { symbol, outputsize: "120" });
      if (!Array.isArray(data.data)) throw new MarketDataError("invalid_data");
      const canonical = (s: string) => s.toUpperCase().replaceAll("-", ".").replaceAll("/", ".");
      const matches = data.data.map(object).filter((row) => typeof row.symbol === "string" && canonical(row.symbol) === canonical(symbol) && row.country === "United States" && row.currency === "USD" && row.instrument_type === "Common Stock" && (row.exchange === "NASDAQ" || row.exchange === "NYSE"));
      const unique = [...new Map(matches.map((row) => [`${row.symbol}:${row.mic_code}`, row])).values()];
      if (unique.length !== 1) throw new MarketDataError("unavailable");
      const row = unique[0];
      return { symbol, name: string(row.instrument_name), providerSymbol: string(row.symbol), exchange: string(row.exchange), mic: string(row.mic_code), currency: string(row.currency), timezone: string(row.exchange_timezone) };
    },
    async history(reference: StockReference, start, end) {
      validDate(start); validDate(end);
      const data = await get("time_series", { symbol: reference.providerSymbol, mic_code: reference.mic, interval: "1day", start_date: start, end_date: `${end} 23:59:59`, outputsize: "5000", order: "asc", adjust: "splits" });
      const meta = object(data.meta);
      if (meta.symbol !== reference.providerSymbol || meta.currency !== reference.currency || meta.interval !== "1day" || (meta.mic_code !== undefined && meta.mic_code !== reference.mic) || (meta.exchange_timezone !== undefined && meta.exchange_timezone !== reference.timezone)) throw new MarketDataError("invalid_data");
      const bars = normalizeBars(data.values, start, end);
      if (bars.length >= 5000) throw new MarketDataError("invalid_data");
      return bars;
    },
  };
}

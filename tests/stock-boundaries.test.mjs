import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { applicationBoundaries } from "./helpers/application-boundaries.mjs";
import { supportedSymbols } from "../src/lib/stocks/universe.ts";
globalThis.qaMarket = {};
applicationBoundaries({
  "lib/market-data/server": "export function getMarketRepository(){return globalThis.qaMarket.repository}",
  "next/navigation": "export function notFound(){throw new Error('NOT_FOUND')} export function useSearchParams(){return null} export function useRouter(){return {refresh(){}}}",
  "components/watchlists/add-to-watchlist": "export function AddToWatchlist(){return null}",
});
const { searchStocks, listStocks } = await import("../src/lib/stocks/catalog.ts");
const { GET } = await import("../src/app/api/stocks/search/route.ts");
const { default: StockPage } = await import("../src/app/stocks/[symbol]/page.tsx");
const { default: ScreenerPage } = await import("../src/app/screener/page.tsx");
const { default: MarketPage } = await import("../src/app/market/page.tsx");
const render = (component, props = {}) => renderToStaticMarkup(createElement(component, props));
const page = (symbol, searchParams = {}) => StockPage({ params: Promise.resolve({ symbol }), searchParams: Promise.resolve(searchParams) });
function repository() {
  return {
    references: async function(symbols) { const refs=await Promise.all(symbols.map(symbol=>this.reference(symbol))); return new Map(refs.filter(Boolean).map(ref=>[ref.symbol,ref])); },
    histories: async function(symbols) { return (await Promise.all(symbols.map(async symbol=>(await this.history(symbol)).map(bar=>({...bar,symbol}))))).flat(); },
    states: async () => [],
    reference: async symbol => ({ symbol, name: symbol === "AAPL" ? "Apple Inc." : "Company " + symbol, currency: "USD" }),
    history: async () => [{ date: "2026-10-09", close: 100, volume: null }, { date: "2026-10-12", close: 101, volume: 0 }],
    state: async () => null,
  };
}
test("real catalog supports ticker/company search, ranking, limits and missing metadata", async () => {
  globalThis.qaMarket.repository = repository();
  assert.deepEqual(await searchStocks(" apple "), [{ symbol: "AAPL", name: "Apple Inc." }]);
  assert.equal((await searchStocks("a"))[0].symbol, "AAPL");
  assert.equal((await searchStocks("v"))[0].symbol, "V");
  assert.equal((await searchStocks("Company")).length, 8);
  assert.deepEqual(await searchStocks("   "), []);
  assert.deepEqual(await searchStocks("unknown-company"), []);
  globalThis.qaMarket.repository.reference = async () => null;
  assert.deepEqual(await searchStocks("AAPL"), []);
  assert.equal((await listStocks()).length, supportedSymbols.length);
  assert.ok((await listStocks()).every(stock => stock.name === "Reference metadata unavailable"));
});
test("search endpoint enforces length and keeps database failures out of HTTP responses", async () => {
  globalThis.qaMarket.repository = repository();
  const request = q => GET(new Request("http://localhost/api/stocks/search?q=" + encodeURIComponent(q)));
  assert.equal((await request("x".repeat(100))).status, 200);
  let reads = 0;
  globalThis.qaMarket.repository.reference = async () => { reads++; throw Error("private-storage-detail"); };
  assert.equal((await request("x".repeat(101))).status, 400);
  assert.equal(reads, 0);
  const failure = await request("AAPL");
  assert.equal(failure.status, 503);
  assert.ok(!(await failure.text()).includes("private-storage-detail"));
  assert.deepEqual(await (await request("")).json(), { results: [] });
});
test("stock routes distinguish unsupported symbols, missing references, empty and partial histories", async () => {
  globalThis.qaMarket.repository = repository();
  await assert.rejects(page("NOT-A-STOCK"), /NOT_FOUND/);
  assert.match(renderToStaticMarkup(await page("aapl")), /Apple Inc/);
  globalThis.qaMarket.repository.reference = async () => null;
  assert.match(renderToStaticMarkup(await page("AAPL")), /Market data unavailable/);
  globalThis.qaMarket.repository = { ...repository(), history: async () => [] };
  const empty = renderToStaticMarkup(await page("AAPL"));
  assert.match(empty, /No price data available/);
  assert.match(empty, /Not enough price history/);
  assert.match(empty, /Unavailable/);
  globalThis.qaMarket.repository = repository();
  const partial = renderToStaticMarkup(await page("AAPL"));
  assert.match(partial, /101.00/);
  assert.match(partial, /Unavailable/);
  globalThis.qaMarket.repository.history = async () => { throw Error("private-storage-detail"); };
  await assert.rejects(page("AAPL"), /private-storage-detail/);
});
test("invalid screener parameters avoid storage; failed scans reject instead of showing no matches", async () => {
  globalThis.qaMarket.repository = {
    ...repository(),
    reference: async () => { assert.fail("Invalid query must not read storage"); },
  };
  const html = renderToStaticMarkup(await ScreenerPage({ searchParams: Promise.resolve({ return1d: ["1", "2"] }) }));
  assert.match(html, /Correct the filters/);
  globalThis.qaMarket.repository = { ...repository(), history: async () => { throw Error("private-storage-detail"); } };
  await assert.rejects(MarketPage({ searchParams: Promise.resolve({}) }), /Unusual activity data could not be loaded/);
  await assert.rejects(ScreenerPage({ searchParams: Promise.resolve({}) }), /Screener data could not be loaded/);
  globalThis.qaMarket.repository.history = async symbol => {
    if (symbol === "AAPL") throw Error("private-storage-detail");
    return [];
  };
  const partial = renderToStaticMarkup(await ScreenerPage({ searchParams: Promise.resolve({}) }));
  assert.ok(partial.includes(`Matches (${supportedSymbols.length - 1})`));
  assert.ok(!partial.includes("private-storage-detail"));
});
test("route loading, not-found and error components retain distinct safe states", async () => {
  for (const path of ["stocks/[symbol]", "account", "watchlist", "screener", "market", ""]) {
    const prefix = "../src/app/" + (path ? path + "/" : "");
    const { default: Loading } = await import(prefix + "loading.tsx");
    const { default: ErrorState } = await import(prefix + "error.tsx");
    assert.match(render(Loading), /role="status"/);
    const html = render(ErrorState, { error: Error("private-storage-detail"), reset() {} });
    assert.match(html, /role="alert"/);
    assert.ok(!html.includes("private-storage-detail"));
  }
  const { default: Missing } = await import("../src/app/stocks/[symbol]/not-found.tsx");
  assert.match(render(Missing), /not found/i);
});

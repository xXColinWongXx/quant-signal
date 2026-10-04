import assert from "node:assert/strict";
import test from "node:test";
import { pricesForTimeframe, dailyChange } from "../src/lib/market-data/prices.ts";
import { getStockPrices } from "../src/lib/market-data/service.ts";

test("calendar windows clamp month ends and keep boundary observations", () => {
  const history = [
    { date: "2024-02-28", close: 1 },
    { date: "2024-02-29", close: 2 },
    { date: "2024-03-31", close: 3 },
  ];
  assert.deepEqual(pricesForTimeframe(history, "1M"), history.slice(1));
  assert.deepEqual(pricesForTimeframe([], "1Y"), []);
  assert.equal(pricesForTimeframe(history.slice(-1), "1M").length, 1);
});

test("daily change handles gains, losses, flat prices, and missing baselines", () => {
  const quote = { price: 105, previousClose: 100, asOf: "2026-10-02" };
  assert.deepEqual(dailyChange(quote), { amount: 5, percent: 5 });
  assert.deepEqual(dailyChange({ ...quote, price: 95 }), { amount: -5, percent: -5 });
  assert.deepEqual(dailyChange({ ...quote, price: 100 }), { amount: 0, percent: 0 });
  assert.equal(dailyChange(null), null);
  assert.equal(dailyChange({ ...quote, previousClose: null }), null);
  assert.equal(dailyChange({ ...quote, previousClose: 0 }), null);
});

test("demo quotes match the last two observations and timeframe sizes increase", async () => {
  for (const symbol of ["AAPL", "MSFT"]) {
    const data = await getStockPrices(symbol);
    assert.equal(data.source, "demo");
    assert.equal(data.quote.price, data.history.at(-1).close);
    assert.equal(data.quote.previousClose, data.history.at(-2).close);
    assert.equal(data.quote.asOf, data.history.at(-1).date);
    assert.ok(data.history.every((point, index) => point.close > 0 && (!index || point.date > data.history[index - 1].date)));
    const lengths = ["1M", "3M", "1Y"].map((range) => pricesForTimeframe(data.history, range).length);
    assert.ok(lengths[0] < lengths[1] && lengths[1] < lengths[2]);
    assert.deepEqual(await getStockPrices(symbol.toLowerCase()), data);
  }
});

test("securities without fixtures remain empty instead of receiving fabricated fallback prices", async () => {
  assert.deepEqual(await getStockPrices("NVDA"), { currency: "USD", source: "demo", quote: null, history: [] });
});

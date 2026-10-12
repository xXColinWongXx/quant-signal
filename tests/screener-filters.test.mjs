import assert from "node:assert/strict";
import test from "node:test";
import { parseScreenerQuery, screenerUrl } from "../src/lib/screener/filters.ts";
test("empty query defaults and example thresholds use display units", () => {
  assert.equal(screenerUrl(parseScreenerQuery({}).state), "/screener");
  const parsed = parseScreenerQuery({ return20d: "10", relVolume: "2" });
  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(parsed.state.numeric.return20d, { value: 10, operator: "gte" });
});
test("URL serialization preserves zero, negative z-scores, operators, false SMA, and sorting", () => {
  const params = { return1d: "0", return1dOp: "gt", returnZScore: "-2", returnZScoreOp: "lte", aboveSma20: "false", sort: "return20d", direction: "desc" };
  const parsed = parseScreenerQuery(params);
  assert.deepEqual(parsed.errors, []);
  const url = new URL(screenerUrl(parsed.state), "http://localhost");
  assert.deepEqual(parseScreenerQuery(Object.fromEntries(url.searchParams)).state, parsed.state);
});
test("malformed, duplicate, unknown and non-finite parameters are rejected", () => {
  for (const params of [{ return1d: "NaN" }, { return1d: "Infinity" }, { return1d: "0x10" }, { return1d: ["1", "2"] }, { return1dOp: "bad" }, { aboveSma20: "maybe" }, { sort: "score" }, { direction: "sideways" }, { relVolume: "-1" }, { volatility: "-1" }, { typo: "2" }]) assert.ok(parseScreenerQuery(params).errors.length, JSON.stringify(params));
});
test("blank fields are inactive and signed decimal/exponent values are supported", () => {
  const parsed = parseScreenerQuery({ return1d: " ", return1dOp: "lt", return20d: " -1.5e1 " });
  assert.equal(parsed.state.numeric.return1d, undefined);
  assert.equal(parsed.state.numeric.return20d.value, -15);
  assert.deepEqual(parsed.errors, []);
});

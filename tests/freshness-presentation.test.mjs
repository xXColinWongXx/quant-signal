import assert from "node:assert/strict";
import test from "node:test";
import "./helpers/register-tsx.mjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
const { MarketDataNotice } = await import("../src/components/market-data-notice.tsx");
test("outdated history does not claim a failed refresh unless one is recorded", () => {
  const freshness = { status: "stale", latestSession: "2026-10-13", lastSuccess: "2026-10-16T01:25:00Z", refreshFailed: false };
  const render = value => renderToStaticMarkup(createElement(MarketDataNotice, { freshness: value }));
  assert.match(render(freshness), /Refresh needs attention/);
  assert.ok(!render(freshness).includes("update failed"));
  assert.match(render({ ...freshness, refreshFailed: true }), /latest update failed/);
  assert.match(render({ ...freshness, status: "unavailable" }), /Price history is not available/);
});

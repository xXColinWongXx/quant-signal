import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks, createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getUnusualActivity } from "../src/lib/unusual-activity/query.ts";
import { classifyAnomalies } from "../src/lib/anomalies/index.ts";

// Node's existing TS runner strips types but not JSX. Transpile only source TSX
// in this test process; use the real React renderer and Next Link component.
const sourceRoot = new URL("../src/", import.meta.url);
const require = createRequire(import.meta.url);
const nextLinkUrl = pathToFileURL(require.resolve("next/link")).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/link") return nextResolve(nextLinkUrl, context);
    let target;
    if (specifier.startsWith("@/")) target = new URL(specifier.slice(2), sourceRoot);
    else if (specifier.startsWith(".") && context.parentURL?.startsWith(sourceRoot.href)) target = new URL(specifier, context.parentURL);
    if (target) {
      for (const suffix of ["", ".tsx", ".ts", "/index.ts"]) {
        const url = new URL(target.href + suffix);
        if (existsSync(fileURLToPath(url)) && /\.(tsx|ts)$/.test(url.pathname)) return nextResolve(url.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith(sourceRoot.href) && url.endsWith(".tsx")) return {
      format: "module", shortCircuit: true,
      source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText,
    };
    return nextLoad(url, context);
  },
});
const { ActivityDashboard } = await import("../src/components/unusual-activity/dashboard.tsx");
const { ActivityReasons } = await import("../src/components/unusual-activity/reasons.tsx");

test("populated cards render context, stock links, engine reasons, and unavailable volume", async () => {
  const history = Array.from({ length: 100 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10), close: 100 + Math.sin(i) }));
  history.at(-1).close *= 1.2;
  const report = await getUnusualActivity([{ symbol: "AAPL", name: "Apple Inc." }], async () => ({ currency: "USD", source: "demo", quote: { price: history.at(-1).close, previousClose: history.at(-2).close, asOf: history.at(-1).date }, history }));
  const html = renderToStaticMarkup(createElement(ActivityDashboard, { rows: report.flagged }));
  for (const text of ["Apple Inc.", "1D return", "20D return", "Relative volume", "Return z-score", "Volume z-score", "annualized", "Why flagged", "Unavailable", "Sort results", "Large Price Move"]) assert.ok(html.includes(text), text);
  assert.match(html, /href="\/stocks\/AAPL"/);
  assert.ok(html.includes("2 of 4 rules evaluated"));
});
test("reason UI reflects engine configuration rather than hard-coded thresholds", () => {
  const value = (value) => ({ value, reason: null });
  const anomalies = classifyAnomalies({ returnZScore: value(-5), volumeZScore: value(0), relativeVolume: value(1), volatilityPercentile: value(50) }, "2026-01-01", { returnZThreshold: 4, returnLookback: 30 });
  const html = renderToStaticMarkup(createElement(ActivityReasons, { anomalies }));
  assert.ok(html.includes("Absolute value of -5.00 σ ≥ 4 σ"));
  assert.ok(html.includes("30 prior daily returns"));
  assert.ok(!html.includes("Elevated Volume"));
});

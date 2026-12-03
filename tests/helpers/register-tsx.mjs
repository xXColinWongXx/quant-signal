import { registerHooks, createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
// Node's existing TS runner strips types but not JSX. Transpile only source TSX
// in this test process; use the real React renderer and Next Link component.
const sourceRoot = new URL("../../src/", import.meta.url);
const require = createRequire(import.meta.url);
const nextFormUrl = pathToFileURL(require.resolve("next/form")).href;
const nextLinkUrl = pathToFileURL(require.resolve("next/link")).href;
const nextNavigationUrl = pathToFileURL(require.resolve("next/navigation")).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/form") return nextResolve(nextFormUrl, context);
    if (specifier === "next/link") return nextResolve(nextLinkUrl, context);
    if (specifier === "next/navigation" && context.parentURL?.startsWith(sourceRoot.href)) return nextResolve(nextNavigationUrl, context);
    // CSS Modules resolve to their own class names so markup can be asserted without a bundler.
    if (specifier.endsWith(".module.css")) return { shortCircuit: true, url: "data:text/javascript,export default new Proxy({},{get:(_,key)=>typeof key==='string'?key:undefined})" };
    let target;
    if (specifier.startsWith("@/")) target = new URL(specifier.slice(2), sourceRoot);
    else if (specifier.startsWith(".") && context.parentURL?.startsWith(sourceRoot.href)) target = new URL(specifier, context.parentURL);
    if (target) {
      for (const suffix of ["", ".tsx", ".ts", "/index.ts"]) {
        const url = new URL(target.href + suffix);
        if (existsSync(fileURLToPath(url)) && /\.(tsx|ts)$/.test(url.pathname)) {
          if (url.href === new URL("lib/market-data/batch.ts", sourceRoot).href) return nextResolve(new URL("../fixtures/demo-batch.ts", import.meta.url).href, context);
          // UI rendering tests use explicit local fixtures, never the configured database/provider.
          if (url.href === new URL("lib/market-data/service.ts", sourceRoot).href) return nextResolve(new URL("../fixtures/demo-prices.ts", import.meta.url).href, context);
          if (url.href === new URL("lib/stocks/catalog.ts", sourceRoot).href) return nextResolve(new URL("../fixtures/demo-catalog.ts", import.meta.url).href, context);
          return nextResolve(url.href, context);
        }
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

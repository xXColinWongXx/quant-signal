import { registerHooks, createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
const root = new URL("../../src/", import.meta.url);
const require = createRequire(import.meta.url);

/** Resolve real application modules; replace only explicitly named boundaries. */
export function applicationBoundaries(replacements) {
  const modules = Object.fromEntries(Object.entries(replacements).map(([key, source]) =>
    [key, "data:text/javascript," + encodeURIComponent(source)]));
  const form = pathToFileURL(require.resolve("next/form")).href;
  const link = pathToFileURL(require.resolve("next/link")).href;
  return registerHooks({
    resolve(specifier, context, next) {
      if (modules[specifier]) return { url: modules[specifier], shortCircuit: true };
      if (specifier === "next/form") return next(form, context);
      if (specifier === "next/link") return next(link, context);
      const target = specifier.startsWith("@/") ? new URL(specifier.slice(2), root)
        : specifier.startsWith(".") && context.parentURL?.startsWith(root.href) ? new URL(specifier, context.parentURL) : null;
      if (target) {
        const key = target.href.slice(root.href.length).replace(/\.(tsx|ts)$/, "");
        if (modules[key]) return { url: modules[key], shortCircuit: true };
        for (const suffix of ["", ".ts", ".tsx", "/index.ts"]) {
          const url = new URL(target.href + suffix);
          if (/\.(ts|tsx)$/.test(url.pathname) && existsSync(fileURLToPath(url))) return next(url.href, context);
        }
      }
      return next(specifier, context);
    },
    load(url, context, next) {
      if (url.startsWith(root.href) && url.endsWith(".tsx")) return {
        format: "module", shortCircuit: true,
        source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
          compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
        }).outputText,
      };
      return next(url, context);
    },
  });
}

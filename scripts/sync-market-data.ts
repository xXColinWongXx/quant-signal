import { requestGate, refreshSummary } from "../src/lib/market-data/refresh-run.ts";
import { randomUUID } from "node:crypto";
import env from "@next/env";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../src/db/schema.ts";
import { getDatabaseUrl } from "../src/db/env.ts";
import { getMarketDataKey } from "../src/lib/market-data/env.ts";
import { twelveData } from "../src/lib/market-data/twelve-data.ts";
import { marketRepository } from "../src/lib/market-data/repository.ts";
import { ingestSymbol } from "../src/lib/market-data/ingest.ts";
import { supportedSymbols, isSupportedSymbol } from "../src/lib/stocks/universe.ts";

env.loadEnvConfig(process.cwd());
const args = process.argv.slice(2);
const reconcile = args.includes("--reconcile");
const selected = args.filter((arg) => arg !== "--reconcile").map((arg) => arg.toUpperCase());
if (selected.some((symbol) => !isSupportedSymbol(symbol))) { console.error("Use supported symbols and optional --reconcile only."); process.exit(1); }
const symbols = selected.length ? [...new Set(selected)] : supportedSymbols;
let client: ReturnType<typeof postgres> | undefined;
let repository: ReturnType<typeof marketRepository> | undefined;
const jobToken = randomUUID();
const results: Awaited<ReturnType<typeof ingestSymbol>>[] = [];
const startedAt = Date.now();
try {
  const key = getMarketDataKey();
  client = postgres(getDatabaseUrl(), { max: 1, connect_timeout: 10 });
  repository = marketRepository(drizzle(client, { schema }));
  if (!await repository.acquire("__market_sync__", jobToken, new Date())) throw new Error("Another sync is running.");
  // Renew at every unit of work and immediately before each bounded API request.
  // Never revive an expired lease or continue after another runner takes ownership.
  const ensureLease = async () => {
    if (!await repository!.renew("__market_sync__", jobToken, new Date())) throw new Error("Refresh lease lost.");
  };
  const provider = twelveData(key, fetch, requestGate(ensureLease));
  for (const symbol of symbols) {
    await ensureLease();
    const result = await ingestSymbol(repository, provider, symbol, { reconcile });
    results.push(result);
    console.log(`${result.symbol}: ${result.status}; ${result.bars} observations${"code" in result ? `; ${result.code}` : ""}`);
    if (result.status === "failed") { process.exitCode = 1; if (result.code === "rate_limit" || result.code === "access") break; }
  }
} catch { console.error("Market-data sync failed. Check server configuration, database migrations, and provider access. Details withheld to protect credentials."); process.exitCode = 1; }
finally {
  const summary = refreshSummary(symbols.length, results);
  if (!summary.complete) process.exitCode = 1;
  console.log(`Refresh ${summary.complete ? "complete" : "incomplete"}: ${summary.updated} updated, ${summary.cached} cached, ${summary.busy} busy, ${summary.failed} failed, ${summary.unattempted} unattempted; ${((Date.now() - startedAt) / 1000).toFixed(1)} seconds.`);
  try { await repository?.release("__market_sync__", jobToken); } catch { console.error("Could not release refresh lease; it will expire automatically."); }
  await client?.end({ timeout: 5 });
}

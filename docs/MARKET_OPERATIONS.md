# Daily market-data operations and release gates

QuantSignal reads normalized PostgreSQL daily OHLCV through its existing provider boundary. Page reloads read storage; they do not ingest provider data. Prices are split-adjusted completed daily observations, not live quotes.

## Local refresh

Use the existing server-only `.env.local` values `DATABASE_URL` and `TWELVE_DATA_API_KEY`. Never put them in `NEXT_PUBLIC_*` variables or commit them.

```sh
pnpm market:sync
# Optional one-symbol verification; a recent successful refresh may be cached:
pnpm market:sync AAPL
# Explicit full reconciliation only when needed:
pnpm market:sync --reconcile
```

Normal updates fetch a short overlapping date window and upsert `(symbol, date)`. Initial ingestion and periodic reconciliation fetch approximately five years. The shared job lease is renewed before each symbol and each paced provider request; renewal requires a still-valid owned lease. An expired worker cannot revive or release a replacement worker's lease. Individual symbol writes retain their separate transactional lease checks. Requests are bounded and paced eight seconds apart. No schema migration is required for renewal.

Freshness is conservative: a refresh error, missing success, a success older than 36 hours, or history more than four calendar days behind the ingestion cutoff marks data stale. This is not an exchange-calendar or guaranteed latest-session check. Weekends/holidays can show an overdue update; a successful download does not guarantee that the provider has published the newest session. The UI always retains the actual session date and only claims a failed update when a stored error exists.

Verified on 2026-10-21: all 12 symbols completed a normal incremental refresh, each receiving 15 overlapping observations. Persisted history increased from 1,257 to 1,261 unique sessions, ending 2026-10-19; requests checked through 2026-10-20. No per-symbol errors remained. The provider did not return a 2026-10-20 session during this verification; do not present the data as today's market.

## Production setup required before deployment

No production schedule is enabled by this branch. Before enabling one, configure an existing hosting scheduled runner (or GitHub Actions) with private `DATABASE_URL` and `TWELVE_DATA_API_KEY` secrets and network access to PostgreSQL. Run `pnpm install --frozen-lockfile` on Node 24.20+ and `pnpm market:sync`. Schedule after the provider's documented completed-session publication window, allow at least 30 minutes, retain sanitized exit status/logs, and arrange operational failure notification. Verify one scheduled run end to end before declaring refresh dependable in production. A UTC schedule must account for US daylight saving time. Do not call the public app page as a substitute for ingestion.

## Universe and quota gate

The centralized `src/lib/stocks/universe.ts` remains the 12-symbol bootstrap universe. The approved V1 target is 50 curated US stocks; it has not been enabled.

The current account usage endpoint reported an eight-credit/minute limit. Its daily allowance was not returned by the checked fields and must be verified in the account dashboard. At one time-series credit per symbol, 50 incremental updates require roughly 50 credits and 6–7 minutes; initial reference plus history loading is roughly 100 credits and 13–14 minutes. Leave budget for retries, reconciliation, and other applications using the same account. Approximately five years for 50 symbols is about 63,000 daily rows. Recheck actual endpoint credit weights and daily allowance before expansion.

## Data licensing gate

Obtain confirmation from Twelve Data for the exact subscription before public deployment. An API key and sufficient quota do not establish redistribution rights. Ask explicitly whether the plan permits:

- public anonymous and signed-in display of US equities prices, charts, volume, and company metadata;
- the intended NYSE/Nasdaq coverage and exchange entitlements;
- persistent five-year OHLCV storage in PostgreSQL, backups, retention, and deletion obligations after subscription cancellation;
- display of derived returns, volatility, anomaly explanations, and ranked lists;
- any required attribution, delay notices, caching limits, or restrictions on downloads/redistribution.

Confirm the daily quota and external-display entitlement in writing/account terms. Do not deploy provider data publicly until these are resolved.

Official references: [API usage](https://support.twelvedata.com/en/articles/5713553-control-over-api-usage), [credits](https://support.twelvedata.com/en/articles/5615854-credits), [individual pricing](https://twelvedata.com/pricing), [business pricing](https://twelvedata.com/pricing-business).

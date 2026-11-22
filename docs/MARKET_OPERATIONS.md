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

Freshness is conservative: a refresh error, missing success, overdue success, or history more than four calendar days behind the ingestion cutoff marks data stale. The success window is 36 hours, extended to 84 hours when the cutoff falls on a weekend so Friday data does not become noisy merely because markets are closed. There is no exchange holiday calendar or guarantee the provider published the latest session. The actual stored date is always shown. Missing attempts, missing success, recorded failures and stale histories are presented separately; absence of a successful scheduled run is not evidence of a provider failure.

Verified on 2026-10-21: all 12 symbols completed a normal incremental refresh, each receiving 15 overlapping observations. Persisted history increased from 1,257 to 1,261 unique sessions, ending 2026-10-19; requests checked through 2026-10-20. No per-symbol errors remained. The provider did not return a 2026-10-20 session during this verification; do not present the data as today's market.

## Production setup required before deployment

The `Daily market refresh` workflow (`.github/workflows/market-sync.yml`) calls the existing `pnpm market:sync` command at **07:23 UTC Tuesday–Saturday** (02:23 EST / 03:23 EDT). This covers Monday–Friday completed sessions using the existing yesterday-after-02:00-New-York cutoff. An evening Monday–Friday UTC cron would be wrong for that cutoff. Holidays may run harmless overlapping updates; no exchange calendar is invented.

**Activation requires manual setup:** merge this workflow onto the default branch, enable GitHub Actions, and add repository Actions secrets `DATABASE_URL` (the intended Neon database, including SSL connection parameters) and `TWELVE_DATA_API_KEY`. Local `.env.local` is not available on GitHub runners. Ensure database network access, migrations, provider entitlements and quota. Node comes from `.nvmrc` and pnpm from `package.json`'s exact `packageManager`; installs use the frozen lockfile. No secrets are included in the workflow or printed.

Manual run after merging:

```sh
gh workflow run market-sync.yml --ref main
gh run list --workflow market-sync.yml --limit 5
gh run view RUN_ID --log-failed
```

The job has a 35-minute limit and serialized concurrency without cancelling an active run. The existing database leases also coordinate local and GitHub runners. The normal command never receives `--reconcile`; its existing automatic age-based and price-revision reconciliation remains intact. A normal run may therefore download full retained history for individual symbols when those existing safeguards require it.

Incomplete/busy/failed/unattempted syncs return nonzero; `pipefail` preserves that result through log capture. A sanitized count/duration summary is attached to the run. Setup failures and missing secrets fail visibly too. Successful symbols remain stored when a later symbol fails; per-symbol errors are displayed by the app, while failures before ingestion starts appear in GitHub and eventually as overdue data. Retry manually after fixing the cause; do not force reconciliation to retry an incremental run.

Enable GitHub Actions web/email notifications, preferably failed-run notifications, for the schedule owner. This workflow does not send email itself. Check the Actions page after the first scheduled execution. GitHub schedules can be delayed or dropped under load, run only from the default branch, and may be disabled after 60 days of inactivity in a public repository. This is not an SLA or an independent missed-run alarm.

References: [scheduling behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), [workflow notifications](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs).

## Universe and quota gate

The centralized `src/lib/stocks/universe.ts` now defines 50 curated US common stocks across 11 sectors, retaining the original 12. Provider resolution and local/private ingestion have been verified; public deployment rights remain a separate gate.

The current account usage endpoint reported an eight-credit/minute limit. Its daily allowance was not returned by the checked fields; the user confirmed 800/day and more than 200 remaining before authorizing this local/private run. At one time-series credit per symbol, 50 incremental updates require roughly 50 credits and 6–7 minutes; initial reference plus history loading is roughly 100 credits and 13–14 minutes. Leave budget for retries, reconciliation, and other applications using the same account. Approximately five years for 50 symbols is about 63,000 daily rows. Recheck actual endpoint credit weights and daily allowance before expansion.

## Data licensing gate

Obtain confirmation from Twelve Data for the exact subscription before public deployment. An API key and sufficient quota do not establish redistribution rights. Ask explicitly whether the plan permits:

- public anonymous and signed-in display of US equities prices, charts, volume, and company metadata;
- the intended NYSE/Nasdaq coverage and exchange entitlements;
- persistent five-year OHLCV storage in PostgreSQL, backups, retention, and deletion obligations after subscription cancellation;
- display of derived returns, volatility, anomaly explanations, and ranked lists;
- any required attribution, delay notices, caching limits, or restrictions on downloads/redistribution.

Confirm the daily quota and external-display entitlement in writing/account terms. Do not deploy provider data publicly until these are resolved.

Official references: [API usage](https://support.twelvedata.com/en/articles/5713553-control-over-api-usage), [credits](https://support.twelvedata.com/en/articles/5615854-credits), [individual pricing](https://twelvedata.com/pricing), [business pricing](https://twelvedata.com/pricing-business).

## Expanded-universe verification — 2026-10-25

- Strict reference validation: all 50 passed, 395.489 seconds, 50 provider requests. No listing rules were relaxed.
- First history run updated 20 symbols, then stopped on PG with a sanitized `storage` error; 29 were unattempted. Its total history duration was not captured. The job lease was released. The precise root cause is unconfirmed; do not classify it as a provider error.
- Normal-command resume for the unfinished 30 symbols completed in 453.2 seconds: 30 updated, no cached/busy/failed/unattempted results. PG succeeded on retry. Existing BRK.B/JPM/V each downloaded 15 overlapping sessions; new stocks downloaded 1,258 observations each. No provider error was reported.
- Stored total: 62,975 rows / 50 symbols, no rows missing OHLCV, no remaining refresh errors. All seven initial metrics and all four anomaly rules are available for every symbol at its own latest supplied session.
- Session dates are mixed: the first 20 end on October 22; the resumed 30 end on October 23. Freshness currently labels both current under its existing tolerance. This does not mean identical session coverage or real-time prices.
- Fifty exact-symbol searches resolve successfully. Production HTTP smoke checks pass for Market, Screener, CSGP, BRK.B and the signed-out Watchlist page. Unknown symbols render the not-found UI. Authenticated browser watchlist mutations remain a manual check; isolated ownership/mutation tests pass.
- Three alternating full-data/analytics benchmark rounds: individual reads use 200 queries, median 3,311 ms; batched reads use 3 queries, median 1,289 ms. Outputs match in every round. These are local data-assembly measurements, not a controlled browser-latency benchmark. Expanded Market/Screener HTTP smoke responses were approximately 1.36/1.35 seconds.
- Lint, typecheck, 166 tests and the Webpack production build passed. No migration is needed.

### Remaining operational verification

A timed normal incremental download across all 50 stocks is still pending. Recent successful symbols can be cached for six hours. After the cache window expires (and after checking remaining account credits), run:

```sh
pnpm market:sync
```

Record the printed duration and updated/cached/failed counts. Do not use `--reconcile` for this verification: that deliberately downloads full history. A cached run does not prove the normal download path. Already verified incremental downloads for the bootstrap symbols do not establish the duration of an all-50 incremental run. Confirm latest session alignment and stored row counts afterward. Full-universe incremental duration is not yet measured.

## QA refresh and latency verification — November 2026

The October 23 stale data was caused by no refresh attempt after October 25;
all 50 stocks had already been backfilled. The first ordinary incremental run
updated all 50 in 395.9 seconds, with zero cached, busy, failed or unattempted
symbols. It returned November 2 bars for a November 3 cutoff.

A second confirmed defect was the adapter's date-only `end_date`: Twelve Data
can exclude that final daily session. Requests now specify `23:59:59` on the
requested cutoff date; normalization still rejects later observations. See
[Twelve Data date-boundary documentation](https://support.twelvedata.com/en/articles/5214728-getting-historical-data).
The corrected normal incremental run updated all 50 stocks in 397.2 seconds,
13 overlapping observations each, no cached/busy/failed/unattempted symbols and
no provider errors. No forced reconciliation or cache reset was needed.
Post-run storage contains 63,395 rows with all 50 latest sessions on November 4,
matching that run's November 4 cutoff. No refresh errors or active leases remain.
This verifies that run, not freshness on subsequent calendar dates.

At the time of that November verification, no scheduler had been enabled. Production
still needs the scheduled runner, credentials, quota headroom and retained job
logs described above. The global refresh row is a lease; per-symbol metadata and
CLI exit status/summary are the completion evidence.

Read-only performance reproduction: `node scripts/profile-discovery.mjs`.
Run without concurrent ingestion so complete-report equality checks use stable
observations and refresh metadata. Median paired data assembly fell from 1,360ms
to 366ms (three queries in both paths; 63,295 versus 4,050 history rows).
Local production HTTP medians across three requests: Market 1,583ms → 285ms;
Screener 1,687ms → 335ms; filtered Screener 1,710ms → 271ms. These are local
wall-clock observations with database/network variability, not latency guarantees.
The first optimized Market request took 1,008ms; subsequent requests were 285ms
and 261ms. No cross-request report cache was added. Both pages render the refreshed
November 4 session. Lint, typecheck, all 183 tests and the Webpack production build
passed.

## Freshness fix verification — 2026-11-21

Before refresh: all 50 latest sessions were November 6. Last successful attempts
were November 8 04:48–04:54 UTC; no per-symbol error was recorded. GitHub listed
only Quality, with no repository Actions secrets configured. The stale state was
consistent with ingestion not being scheduled, not a recorded provider failure.

Authorized normal `pnpm market:sync` completed in **493.5 seconds**: **50 updated,
0 cached, 0 busy, 0 failed, 0 unattempted**, exit 0. No `--reconcile` flag was used.
Some symbols fetched full retained history through existing automatic reconciliation
or overlap-revision handling; that behavior was not bypassed or changed.

Afterward: all 50 latest sessions and checked-through dates = **2026-11-20**;
**63,683** stored rows, zero per-symbol errors and zero active symbol leases.
Market, Screener and AAPL Stock Detail rendered November 20 without stale warnings.
Lint, typecheck, 253 tests and Webpack production build passed; workflow YAML parses.

The Actions workflow is implemented but **not activated or remotely verified**:
secrets, default-branch merge and an observed scheduled run remain deployment gates.

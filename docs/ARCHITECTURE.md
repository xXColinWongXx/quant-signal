# QuantSignal Architecture

## Purpose

This document describes the intended technical boundaries and data flow for QuantSignal.

It should evolve as implementation becomes concrete.

## High-Level Architecture

```text
                    Next.js Web Application
                             |
                             v
                      Server/API Layer
                             |
               +-------------+-------------+
               |                           |
               v                           v
          PostgreSQL                  Market Data
               |                       Provider
               |
       +-------+--------+
       |                |
       v                v
   Raw Prices      Derived Metrics
       |                |
       +--------+-------+
                |
                v
      Product Features / Queries
```

Scheduled workflow:

```text
Scheduled Job
     |
     v
Fetch Market Data
     |
     v
Normalize + Store Raw Data
     |
     v
Calculate Derived Metrics
     |
     v
Persist / Refresh Signals
```

## Core Architectural Principles

### 1. Provider Abstraction

Do not spread provider-specific API calls throughout frontend components or business logic.

Prefer:

```text
External Market Provider
        ↓
Provider Adapter
        ↓
Internal Market Data Service
        ↓
Database / Application
```

### 2. Frontend Should Prefer Internal Data

Avoid:

```text
React component
    ↓
External market API directly
```

Prefer:

```text
React component
    ↓
Next.js server/API layer
    ↓
database / internal data service
```

### 3. Separate Raw and Derived Data

```text
daily_prices
    ↓
metric calculation
    ↓
stock_metrics
```

Benefits:

- recalculation when formulas change,
- easier debugging,
- reproducible historical analysis,
- cleaner tests.

### 4. Keep Metric Logic Deterministic

Quantitative calculations should live in small, testable functions/modules rather than UI components.

## Recommended Stack Direction

### Application
- Next.js
- React
- TypeScript
- Tailwind CSS

### Persistence
Preferred:
- PostgreSQL
- Drizzle ORM

The project may begin without database integration while the initial UI/tutorial foundation is built.

## Initial Data Model

### users
```text
id
email
name
created_at
```

### stocks
```text
symbol
company_name
sector
industry
```

### daily_prices
```text
symbol
date
open
high
low
close
volume
```

Likely key/index:
```text
(symbol, date)
```

### stock_metrics
```text
symbol
date
return_1d
return_5d
return_20d
sma_20
sma_50
relative_volume
volatility_20d
return_zscore
volume_zscore
```

### watchlists
```text
id
user_id
name
created_at
```

### watchlist_items
```text
watchlist_id
symbol
note
created_at
```

### alerts — V2
```text
id
user_id
symbol
metric
operator
threshold
enabled
created_at
```

## Market Data Strategy

Design goals:

- start with a free/low-cost provider,
- cache aggressively,
- persist historical data,
- avoid unnecessary repeated external calls,
- support delayed/polled updates,
- avoid true tick-level requirements,
- keep provider-specific types behind an adapter.

V1 does not require true real-time streaming.

## Scheduled Work

Potential early options:

- hosting-platform cron,
- GitHub Actions schedule,
- small scheduled worker.

Do not introduce distributed queues/orchestration unless a real requirement appears.

## Authentication

Authentication is useful infrastructure but not a differentiating product feature.

Requirements:

- secure sessions,
- protected user data,
- user-owned watchlists,
- future alert ownership.

### Initial implementation

Better Auth provides email/password authentication through the Drizzle adapter.
It reuses `users` (UUID IDs) and adds `sessions`, `accounts`, and `verifications`.
The `accounts.password` column stores Better Auth password hashes. The account
page checks database-backed sessions on the server; client header state is only
presentational. Auth configuration stays server-side and initializes lazily.
Required variables are `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`.
Email delivery, OAuth, and password reset are not enabled. Rate limiting initially
uses process-local storage; multiple instances require a shared strategy.

## Caching

Prioritize:

1. database persistence,
2. server-level caching,
3. provider-response caching.

Do not add Redis until there is a demonstrated need.

## Error Handling

Expect:

- missing symbols,
- provider rate limits,
- market holidays,
- delayed data,
- partial historical history,
- network failures,
- missing values.

Never fabricate missing values.

## Environment / Secrets

Secrets belong in environment variables.

Examples:

```text
DATABASE_URL
MARKET_DATA_API_KEY
BETTER_AUTH_SECRET
```

Do not commit credentials or tokens.

## Deployment Philosophy

Keep V1 deployment simple:

```text
GitHub
  ↓
Next.js host
  ↓
Hosted PostgreSQL
  ↓
Scheduled ingestion/calculation
```

Avoid premature:

- Kubernetes,
- multiple microservices,
- dedicated streaming clusters,
- distributed queues,
- service meshes.

## Testing Priorities

Most important deterministic tests:

- returns,
- moving averages,
- relative volume,
- realized volatility,
- z-scores,
- insufficient-history handling,
- screener/query logic.

## Architecture Change Rule

Before adding a new service/dependency, ask:

1. What concrete requirement does it solve?
2. Can the existing stack solve it reasonably?
3. Does it add recurring cost?
4. Does it create vendor lock-in?
5. Can it be replaced later?
6. Is the complexity appropriate now?

Document major architecture changes here.


## External Services

### Database
- Technology: PostgreSQL
- Hosting provider: Neon
- ORM/migrations: Drizzle
- Local secret: `DATABASE_URL`
- The application should depend on PostgreSQL semantics, not Neon-specific product features unless explicitly justified.

### External-Service Rule
External providers should be replaceable where practical. Provider-specific logic should stay behind adapters/configuration boundaries.

## External Setup Requirements

When a task requires something outside the repository that you cannot create or access directly, stop before assuming it exists and tell me exactly what I need to do.

Examples include:
- creating a hosted database/project,
- obtaining API keys or OAuth credentials,
- creating external service accounts,
- configuring deployment-provider settings,
- adding secrets to `.env.local` or production environment variables,
- enabling third-party APIs,
- setting up webhooks,
- configuring DNS/domains,
- creating cloud resources.

For these cases:
1. Explain what external resource is required.
2. Explain why it is needed.
3. Tell me exactly where to create/configure it.
4. Tell me what value or credential I need to obtain.
5. Tell me where that value should go locally or in deployment settings.
6. Never ask me to paste real secrets into chat or commit them to Git.
7. Continue coding only with placeholders/environment-variable references when the real credential is not required to proceed.

## Authenticated Watchlists

`src/lib/watchlists/repository.ts` uses the existing `watchlists`,
`watchlist_items`, and `stocks` tables. No additional schema/migration is needed.
The composite `(watchlist_id, symbol)` primary key prevents duplicate membership.
Only catalog identity is inserted into `stocks`; price history and metric snapshots
are not persisted by this workflow.

The command layer receives the user ID from a server-side Better Auth session,
validates names (trimmed, 1–80 characters), IDs, and supported stock symbols, and
returns safe errors. App Router server actions provide the UI boundary and
Next.js origin validation for mutations. A client-supplied user ID is never used.
Every repository operation scopes access to the authenticated owner. Item
mutations lock the parent watchlist in a transaction, preventing deletion from
racing the ownership check. Deleting a list cascades to its items; stock catalog
records remain. Repeated additions are idempotent. List names need not be unique.

The `/watchlist` page is dynamic and session-scoped. No shared user-data cache is
introduced. Stock detail pages load the add-to-watchlist selector on demand, so
public pricing remains independent of authentication/database initialization.

`src/lib/watchlists/rows.ts` loads each distinct symbol once per page request and
uses `calculateMetrics` on the full supplied history. Individual data failures
leave the other saved symbols visible. The browser sorts raw metric values and
formats them for display; it does not calculate quantitative metrics. Unavailable
values sort last in both directions, with symbol order resolving ties.

Market data now comes from persisted Twelve Data daily observations. Watchlist
membership remains stored separately in PostgreSQL. Rows expose observation dates
and stale/unavailable states; navigating a watchlist never downloads market history.

No new external setup is required beyond the existing `DATABASE_URL`,
`BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`. A new database must receive the
existing migrations with `pnpm db:migrate`. Tests apply those migrations to an
isolated PGlite database and do not connect to Neon.


## Historical Normalization and Anomalies

`src/lib/anomalies/` is a pure calculation layer beside `src/lib/metrics/`.
Baseline construction reuses observation validation, returns, and realized
volatility; shared sample deviation lives in `src/lib/metrics/statistics.ts`.
It does not fetch data, write tables, or import UI code. Raw observations remain
separate from derived anomaly snapshots. No schema migration is required.

Stock detail pages pass the full supplied history and explicit evaluation date
to `calculateAnomalies`. A small presentation component displays the four rule
results, evidence, unavailable reasons, and coverage. Chart timeframe selection
does not alter calculations. Watchlist integration, discovery dashboard,
screener, and alerts are not added in this milestone.

See METRICS.md for approved baseline windows, sample standard deviations,
midpoint percentile ranks, configurable thresholds, and aggregate coverage states.
AAPL/MSFT support the two price-based rules using synthetic data. Volume rules
await source volume; no new service, dependency, secret, or setup is introduced.


## Unusual Activity Discovery

The dynamic Market page (`/market`) calls `src/lib/unusual-activity/query.ts`.
Its universe comes from the centralized sector configuration, independent of
search's eight-result limit. The default path batches stored reference metadata,
bounded daily-history tails and refresh states in three queries, then calls
`calculateMetrics` and `calculateAnomalies` independently for each symbol at its
latest supplied date. Bulk history/state failures fall back to independent reads
to retain healthy per-symbol outcomes. No provider requests occur during a scan.
The curated catalog is not an exchange-wide universe.

Only snapshots whose anomaly-engine status is `flagged` appear in discovery
results. The UI consumes the engine's reasons, thresholds, baseline descriptions,
and unavailable states. It neither reimplements conditions nor adjusts thresholds
to fill an empty page. A partially evaluated stock can qualify if an available
rule triggers. Per-symbol errors preserve other results; an entirely failed load
raises the route error state rather than reporting no unusual activity.

Coverage reports total securities, at least partly evaluated securities, fully
evaluated securities, unavailable securities, and failed loads. Full evaluation
is a subset of evaluated, not an additional group. Catalog details link to stock
analysis even when a symbol is unflagged or unavailable. Analysis and price dates
are explicit; the page does not claim the fixed demo data is current market data.

`sorting.ts` orders by one selected raw metric. Default: absolute return z-score
descending. Alternatives: absolute 1D return, signed 20D return, relative volume,
signed volume z-score, annualized volatility (all descending), or symbol ascending.
Unavailable values sort last and ties sort alphabetically. There is no composite
score or saved filters. `formatting.ts` handles presentation only.

Discovery results now depend on persisted real daily observations. Tests inject
controlled histories to verify populated results and failures without altering provider data.
The discovery path now loads the latest 81 stored observations per symbol using an
indexed lateral query. The depth covers the 60-session volatility baseline plus
its 20-return warmup and current observation, SMA50, other configured baselines,
and monthly sparklines. Null observations are retained rather than skipped.
`activityHistoryDepth` derives anomaly requirements from the shared configuration;
update its documented metric requirements if future metrics need longer windows.
Stock-detail charts, watchlists and ingestion retain full-history reads. No report
cache, derived-metric table or new service is introduced.


## Quantitative Screener

The dynamic `/screener` route reuses `getUnusualActivity()` as the existing
market snapshot query, consuming **all rows**, not only anomaly flags. It uses
the same catalog, provider, metric engine, and anomaly engine as discovery.
No database/schema changes, credentials, dependencies, or migration are needed.

`src/lib/screener/filters.ts` validates and serializes bookmarkable query state.
`evaluate.ts` compares existing raw snapshot values and sorts without mutating
inputs; it contains no return, volatility, volume, or z-score formulas.
Components handle controls and display through shared formatting helpers.
Native GET submissions and sort links preserve applied URL state. Reset navigates
to the bare route, also clearing unsent form edits. Invalid query values, repeated
parameters, and unknown keys block results rather than silently broadening a scan.

All active filters combine with AND. Failed requests never match. Missing active
metrics exclude a row; inactive missing metrics do not. Incomplete evaluation is
reported before a known false condition when both occur. An entirely failed
query raises the route error boundary. Partial failures retain valid results.
All configured securities can use persisted daily closes and volume when available;
provider gaps and insufficient history remain explicit unavailable results.


## Persisted daily market data

The runtime synthetic provider has been removed. Its deterministic examples live
only in `tests/fixtures/`. `src/lib/stocks/universe.ts` is the single configuration
for 50 curated US common stocks grouped across 11 sectors, retaining the initial 12. Supported symbols are separate from provider-backed
company/exchange/currency/timezone metadata in `stocks`. Existing watchlist keys
are preserved. Missing reference metadata is explicitly unavailable.

`market-data/twelve-data.ts` translates Twelve Data responses into internal
`StockReference` and `DailyBar` values. `repository.ts` stores normalized OHLCV in
`daily_prices`, keyed by `(symbol, date)`. Prices use the explicitly requested
split-adjusted basis; source, adjustment and retrieval timestamps are persisted.
No derived metric tables or provider technical-indicator endpoints are added.

`pnpm market:sync` ingests the configured universe; optional positional symbols
restrict the run. `--reconcile` refreshes the retained five-year window. Initial
backfill requests five years; incremental updates request from the latest stored
session minus 14 calendar days. A changed overlapping close triggers a full
reconciliation, as does a 30-day reconciliation age. Full replacement is atomic,
retains approximately five years, and rejects an unexpectedly truncated response.
Short listing history is allowed on initial ingestion; metric windows stay strict.

A database lease fences writes for each symbol; a job lease prevents overlapping
CLI runs from sharing the API budget. Leases expire after ten minutes. Request
starts are paced eight seconds apart, before starting the separate 20-second network
timeout. CLI summaries distinguish updated, cached, busy, failed and unattempted
symbols; any incomplete run exits unsuccessfully. Failures retain last-good data, store only a
safe error code, and back off for 15 minutes. Access/rate-limit errors stop the run.
Successful same-cutoff runs are cached for six hours, permitting a later incremental
retry for delayed publication. No automatic retry loop spends an unbounded number
of credits.

Completed-through is the previous New York date with a two-hour publication buffer.
No same-day bar is admitted. The provider supplies actual sessions; weekends are
not fabricated. This cutoff is conservative, not an exchange calendar or guarantee
of provider finality. Missing known observations remain null; an entirely omitted
session cannot be inferred reliably without a calendar. Provider corrections are
reconciled rather than treated as immutable observations.

Product reads use PostgreSQL only, never the provider. Quotes are the latest stored
close and previous stored close. History is ascending and preserves null values for
analytics. Charts omit connecting lines when their selected range contains missing
closes. Freshness is stale after a failed refresh, 36 hours without a successful
refresh, or a latest session more than four calendar days behind the cutoff. This
is a conservative operational heuristic, not a market-open calendar. Latest session
and refresh dates are distinct. Existing metric/anomaly formulas are unchanged.

Local sync requires DATABASE_URL and server-only TWELVE_DATA_API_KEY. Production
needs an external scheduled invocation (recommended daily after 02:00 New York,
with an additional later retry if publication is delayed); no hosted scheduler is
provisioned by this branch. No WebSockets, live quotes, new service, or Redis.
Public display/storage/attribution rights must be confirmed with Twelve Data before
public deployment. Never log request URLs, credentials, or raw provider errors.

## Market experience and ingestion lease renewal

`market-leaders.ts` ranks existing `ActivityReport.rows` values on the latest available analysis session. It never computes metrics or changes anomaly qualification. Presentation formatting remains separate. The original anomaly results supply all flagged labels.

The CLI renews its owned job lease before each symbol and each paced request; expired ownership cannot be revived. Per-symbol transactional write protection remains in place. No database migration or provider format change is introduced. Production scheduling remains an external deployment gate; see `MARKET_OPERATIONS.md`.

## Product UI composition

Shared presentation lives in `src/components/market/`. `universeBreadth` counts
existing daily-return outputs on the newest analysis session without recalculating
returns or modifying qualification. The activity query exposes at most 32 points
from its already-loaded one-calendar-month history for sparklines. Only date and
close are serialized in that preview; nulls are preserved and no extra provider
request is introduced. Watchlist rows call the existing anomaly engine with the
same loaded history/evaluation date as their metric snapshot, once per unique symbol.

Chart helpers select a calendar range or nearest actual date; they do not produce
new prices or metric formulas. The SVG chart retains explicit gap handling and a
price-data table, with pointer/touch selection and a native keyboard range control.
No new dependency, schema change, auth change or ingestion change is required.

### Institutional workspace presentation

The client-only price chart uses Lightweight Charts with supplied normalized daily history, not a hosted chart/data service. Optional OHLC fields support candles; missing OHLC disables candle mode, missing volume remains unavailable, and the accessible price table retains missing observations. Ranges include 1M, 3M, 6M, YTD, 1Y and all loaded history. YTD is anchored to the latest stored observation. TradingView NOTICE and attribution are displayed with the chart. Analytics, persistence, provider calls and authorization remain unchanged.

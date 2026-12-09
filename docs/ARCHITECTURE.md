# QuantSignal Architecture

QuantSignal is a server-rendered, end-of-day market research application. Its V1 product surface is feature-frozen: Market, Stock Detail, Screener, and authenticated Watchlists share persisted OHLCV and one deterministic quantitative pipeline.

## System flow

```text
Twelve Data (current provider)
        ↓
src/lib/market-data/twelve-data.ts       provider adapter / validation
        ↓
src/lib/market-data/ingest.ts             normalized, bounded ingestion
        ↓
src/lib/market-data/repository.ts         PostgreSQL persistence (Drizzle)
        ↓
daily_prices + stock reference/refresh state
        ↓
metrics → anomaly rules → discovery/query composition
        ↓
Next.js server routes and application UI
```

The explicit refresh command (`pnpm market:sync`) owns provider calls. Product page rendering reads PostgreSQL through server-side market-data services; it does not fetch Twelve Data. The refresh path validates provider responses, normalizes observations, and upserts by `(symbol, date)`. Job and per-symbol leases prevent overlapping runs from writing out of order. A failed refresh preserves last-good rows and records safe status for freshness presentation.

## Boundaries

| Layer | Responsibility | Location |
| --- | --- | --- |
| Provider | Translate and validate external payloads as internal contracts; hold provider key server-side | `src/lib/market-data/twelve-data.ts`, `types.ts`, `env.ts` |
| Ingestion | Select incremental/reconciliation windows, coordinate pacing and leases, preserve valid stored history on failure | `src/lib/market-data/ingest.ts`, `refresh-run.ts`, `scripts/sync-market-data.ts` |
| Repository/storage | Read/write normalized market observations, catalog identity, refresh state, and user-owned watchlists | `src/lib/market-data/repository.ts`, `src/lib/watchlists/repository.ts`, `src/db/` |
| Analytics | Pure deterministic calculations from supplied observations; no provider, database, or UI dependency | `src/lib/metrics/`, `src/lib/anomalies/` |
| Discovery and screening | Assemble bounded stored histories, evaluate shared analytics, sort/filter resulting values | `src/lib/unusual-activity/`, `src/lib/screener/` |
| Application | Validate route/query input, invoke server services/actions, present results and states | `src/app/`, `src/components/` |

### Why the provider boundary exists

The rest of the application consumes internal `DailyBar` and stock-reference types rather than Twelve Data response shapes. Provider-specific URLs, authentication, response parsing, and provider errors stay inside the adapter. Replacing Twelve Data therefore means implementing the same internal provider contract and mapping its output; metrics, anomaly classification, PostgreSQL schema, discovery, and UI do not need to learn the new provider's response format. Licensing and data permissions still need to be checked for each source and use.

## Storage and quantitative pipeline

`daily_prices` stores normalized adjusted daily OHLCV keyed by symbol and session date. Raw observations stay separate from calculated outputs; metrics and anomaly snapshots are computed from history at read/evaluation time and are not independently persisted. Null or insufficient history stays explicit rather than being filled or inferred. See [Metrics](METRICS.md) for exact windows, thresholds, and interpretation.

The Market and Screener paths batch catalog, bounded history, and refresh-state reads. Stock Detail and Watchlists use the stored history needed by their respective views. Each route uses the shared calculations; the UI does not duplicate formula logic. Caching is request/data scoped as implemented; user-specific watchlist output is session-scoped and must not be shared between users.

## Authentication and ownership

Better Auth uses PostgreSQL sessions and credentials via the Drizzle adapter. `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` are server-only configuration. Protected server routes/actions validate the session on the server; client header state is presentational. Watchlist commands receive an owner ID derived from the server-validated session, never a client-supplied ID. Repository reads and mutations are owner-scoped, and item operations recheck/lock the parent list transactionally. See `tests/auth-boundaries.test.mjs`, `tests/auth.test.mjs`, and `tests/watchlists.test.mjs`.

Email delivery, password reset, OAuth, and profile editing are not configured. Rate limiting currently uses Better Auth's process-local store; use a shared store and configure trusted proxy/IP handling before a multi-instance deployment.

## Configuration and operations

Required application configuration: `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`. `TWELVE_DATA_API_KEY` is required only for provider-backed refresh. All are server-side; none use a `NEXT_PUBLIC_` prefix. `.env.example` contains placeholders only. See [Deployment Checklist](DEPLOYMENT.md), [Market Operations](MARKET_OPERATIONS.md), and `README.md` for setup and release gates.

Migrations are explicit deployment steps and live in `drizzle/`; the app does not migrate on page load or startup. Tests use isolated fixtures and PGlite where PostgreSQL behavior is needed. They do not require a production database, provider credential, or licensed seed dataset.

## Public demo-data boundary

There is no public seeded/static market-data mode today. Test fixtures are synthetic and test-only. A future portfolio demo could load a permitted static dataset into the same `daily_prices`/reference tables and use the existing repository, metric, anomaly, and route layers. It should label the data with its as-of date and demo status. Do not copy Twelve Data responses into a seed or publish provider-derived observations until the exact redistribution and storage rights are confirmed in writing.

## Production architecture

The app needs a Next.js host, PostgreSQL, configured HTTPS auth origin, and explicit migrations. Live-provider deployment additionally needs server-side provider credentials, verified external-use rights, and a scheduled `market:sync` runner with retained sanitized job results and operational failure notification. The repository includes a scheduled/manual GitHub Actions wrapper for the existing command (`.github/workflows/market-sync.yml`). It becomes active only after default-branch merge, Actions enablement and repository-secret configuration. Hosting, secrets and independent missed-run monitoring are not provisioned. Avoid adding queues, microservices, streaming infrastructure, or a separate analytics implementation without a demonstrated requirement.


### Daily Market Brief

Market opts into a bounded 82-observation tail per supported stock through the
existing three-query batch. Current rows are reused; `src/lib/daily-brief/compare.ts`
calculates only the preceding snapshot, filtering observations to that date first.
Other activity consumers retain the 81-observation tail. No snapshots, schema,
provider requests, or persistent caches were added.

The comparison pair is the latest session represented by current metrics and the
newest stored observation date before it. A stock must contain both exact dates.
Transitions require complete rule coverage in both snapshots; independently
available metric pairs may still appear in change rankings. Those rankings use
absolute differences with symbol tie-breaks, not new anomaly thresholds or scores.
Stored adjusted history is not a vintage archive: later provider corrections cannot
be reversed, and a universe-wide missing session cannot be inferred without a calendar.


### Guided stock analysis

`src/lib/education/guided-analysis.ts` consumes existing MetricSnapshot,
AnomalySnapshot, quote and freshness outputs. It returns structured steps with
category, headline, explanation and canonical glossary-linked evidence, plus a
compact synthesis. No history processing, data fetching or threshold evaluation
occurs in this layer. Anomaly statements require aligned sessions and the engine’s
triggered status; non-triggering rules are not described as a statistically typical
range. Price direction comes from 1D return, independently of z-score sign. SMA
comparisons require a quote from the metrics session. Missing checks remain unknown.
The Stock Detail explanation component renders this as an optional walkthrough,
replacing its earlier reading summary while keeping chart and raw evidence intact.


### Historical Signal Explorer

Stock Detail passes its already-loaded history and current snapshots to the pure
`src/lib/historical-context/index.ts` helper. No additional storage queries,
provider requests, services, persistence or client calculation were introduced.
Non-anomalous current conditions exit before scanning historical states. Rolling
metrics are computed once per past session; prior baseline readings are reused.
The current configuration is used for historical classification. All data is
truncated at the displayed as-of session before matching or outcome calculation.

The server-rendered Historical Context section shows criteria, median-first
outcomes and an expandable chronological event table. Guided Analysis links to
its anchor when flagged. Canonical historical-outcome education lives alongside
the existing glossary. The chart remains unchanged; no event-marker integration
is included. Profile with `node scripts/profile-historical-context.mjs` (read-only).

### Historical Market sessions

`/market?date=YYYY-MM-DD` and `/stocks/[symbol]?date=YYYY-MM-DD` analyse a stored
session as of that date. `src/lib/market-data/sessions.ts` derives selectable
sessions from stored coverage (at least half the universe with a valid close and
82 sessions of history), validates the parameter without substitution, and
provides `pricesAsOf`, which removes later observations before any calculation.
`getUnusualActivity` applies it to every security and then runs the unchanged
metric, anomaly, Brief, breadth, leader and map code. Storage gains a bounded
`recentHistories(..., through)` tail and one grouped `sessionCoverage` query; no
provider calls, migrations or precomputation. Historical rows omit latest-refresh
freshness and show session coverage instead. Details, limits and measurements:
`docs/plans/active/market-session-history.md`.

### Historical Context maturation

`historicalComparisons` extends the existing helper to the conditions actually triggered on the selected session. All choices share one prior-state reconstruction and a per-event outcome cache; `historicalContext` retains its original first-triggered result. Server-side `researchData` sends deduplicated compact event evidence and condition membership to a client explorer, omitting full metric/anomaly/configuration snapshots. Condition, horizon and sort controls update validated query state through the native History API without storage/provider requests or recalculation. Event rows are paginated in groups of 20; the compact empirical plot includes all available returns.

Historical event links use the existing Stock Detail route and exact date validation. A bounded, parsed research token restores only a same-security route, cutoff and supported controls, retaining Market, Screener (`screen`) and Watchlist (`watch`) context separately; each is re-validated where it is read. The session catalogue is reused on historical pages; latest pages with historical matches read it once to disable links for dates outside selectable coverage. Inline event evidence remains available for those dates. No migration, new dependency, provider access or persistent research state was added.

### Screener exploration and session context

The GET URL remains the applied state. The client editor receives compact per-security numeric/SMA values rather than histories and uses the same `evaluateValues` function as server filtering. Draft changes make no requests; applying submits the existing screen. Historical screens validate the shared session catalog and use bounded `getUnusualActivity` reads through the selected date. A missing exact-date observation is unavailable, including for an otherwise empty screen. Stock Detail carries a validated filter query in `screen`; return destinations are rebuilt as local Screener URLs, never accepted as arbitrary URLs.

### Personalized watchlist monitoring

Owner-scoped list retrieval remains server-only. The page loads the shared stored-session catalog and a single deduplicated price batch. Watchlist retrieval now requests an 82-observation tail (current engine depth plus the preceding session), with the existing full-history fallback on storage failure. Current snapshots and preceding snapshots use the same `compareSessions`/`anomalyTransition` utilities as the Market Brief. The explicit catalog session pair prevents a sparse personal universe from substituting an older comparison date. Catalog failure disables comparisons rather than hiding lists or substituting dates.

The client receives unique metric rows, compact comparison evidence and 20 dated closes, never full histories. One table serves all lists or a selected list; activity and sorting use native history state without server/provider requests. Stock Detail carries validated `watch` query state and reconstructs a local return link. Authentication return URLs are limited to internal research routes. Every mutation still resolves the authenticated owner on the server and checks ownership in the existing repository. No schema or persistence additions.

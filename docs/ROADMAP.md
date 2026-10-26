# QuantSignal Roadmap

## Purpose

This is the implementation-order source of truth.

It should change throughout the project as work is completed, priorities change, or technical discoveries require adjustment.

The goal is to maximize:

> **useful product value / implementation complexity**

## Current Status

### Product-completion pass

- [x] Existing stock pages, watchlists, metrics, anomaly detection, unusual activity, and URL-based screener implemented.
- [x] Market shows daily gainers/declines, relative volume, volatility, and 20-session momentum even without anomalies. Rankings reuse existing outputs and do not imply anomaly qualification.
- [x] Stock detail places compact activity context and the existing chart before grouped metrics and expandable diagnostics.
- [x] Renewable ingestion job lease and normal incremental refresh verified for the bootstrap universe.
- [ ] Configure and verify production EOD scheduling and operational failure monitoring.
- [x] Confirm provider quota for the approved local/private 50-stock backfill.
- [ ] Confirm public display/storage licensing.
- [x] Expand the centralized universe to 50 stocks and validate/backfill all listings locally.
- [ ] Time a normal all-50 incremental download after the ingestion cache window; complete authenticated manual workflow checks.
- [ ] Complete QA hardening and deployment verification.

See `docs/MARKET_OPERATIONS.md` for refresh commands, measured results, limitations, and release gates. Historical similar-event exploration is not implemented by this pass; current historical normalization should not be represented as a complete explorer.

### Setup

- [x] Choose project direction
- [x] Create source-of-truth planning document
- [x] Create Next.js project
- [x] Initialize local Git repository
- [x] Add compact Codex documentation
- [ ] Create/push GitHub repository
- [x] Confirm local dev server and basic checks
- [x] Begin tutorial-derived application shell

Update this section as the actual repository progresses.

# Phase 1 — Application Foundation

## Goal

Get the generic full-stack shell working quickly.

## Scope

- [ ] Next.js application shell
- [ ] global styling
- [ ] typography
- [ ] reusable layout
- [ ] navigation
- [ ] QuantSignal branding
- [ ] stock search UI
- [ ] stock detail route
- [ ] historical price chart
- [ ] basic market-data integration

Use the tutorial for infrastructure concepts, but do not copy its branding, hierarchy, or exact product layout.

### Target Divergence
`1–2 / 5`

# Phase 2 — Persistence and User Features

- [x] PostgreSQL setup
- [x] Drizzle ORM
- [x] initial schema/migrations
- [x] authentication
- [x] basic watchlists
- [x] watchlist item CRUD

# Phase 3 — Quantitative Foundation

- [x] 1D return
- [x] 5D return
- [x] 20D return
- [x] SMA20
- [x] SMA50
- [x] relative volume
- [x] 20D realized volatility
- [x] unit tests
- [x] expose metrics on stock detail page

The engine and stock-page display are implemented against synthetic demo closes.
Relative volume is implemented and tested, but remains unavailable in the UI
until the data source supplies volume. No live market-data integration is implied.

### Target Divergence
`~3.5 / 5`

# Phase 4 — Smart Watchlist

- [x] metric columns
- [x] sorting
- [ ] anomaly/activity badges
- [x] direct links to analysis

Optional only if inexpensive:

- [x] multiple watchlists
- [ ] notes

Authenticated watchlists now support creation, rename, deletion, stock addition/removal,
and ownership isolation. Metric columns reuse the Phase 3 engine; sorting keeps
unavailable values last. Prices/history remain synthetic for AAPL/MSFT, and
relative volume remains unavailable without source volume. Activity badges and
notes are deferred; no anomaly logic is included.

### Target Divergence
`~4 / 5`

# Phase 5 — Historical Baselines and Anomaly Engine

- [x] return z-score
- [x] volume z-score
- [x] historical percentile helpers
- [x] explicit lookback definitions
- [x] insufficient-history behavior
- [x] deterministic tests
- [x] transparent anomaly rules

Example:

```text
abs(return_zscore) >= 2
volume_zscore >= 2
relative_volume >= 2
```

Implemented with 60-prior-return and 20-prior-volume z-scores, midpoint
percentile helpers, and a 60-prior-value volatility percentile. Four configurable
rules expose reasons and incomplete coverage on stock detail pages. Volume rules
remain unavailable with the current demo source. Strong Momentum and watchlist
badges remain deferred; no discovery dashboard or screener is included.

### Target Divergence
`5 / 5`

# Phase 6 — Unusual Activity Dashboard

- [x] unusual-activity query
- [x] ranked/sorted activity feed
- [x] explanation of why each security was flagged
- [x] links to stock analysis
- [x] empty/loading/error states

The Market homepage now scans the full 12-security sample catalog, includes only
engine-flagged results, ranks by named metrics, and explains engine-provided
reasons. Coverage distinguishes partial evaluation, missing history, and load
failures. The unchanged demo currently produces no flags: AAPL/MSFT have partial
price-only coverage; ten catalog names lack history. Populated results are tested
with isolated fixtures, not fabricated application data. No live market discovery
is implied.

# Phase 7 — Screener

Initial filters:

- [x] 1D return
- [x] 20D return
- [x] relative volume
- [x] return z-score
- [x] volume z-score
- [x] realized volatility
- [x] price above SMA20
- [x] price above SMA50

UX:

- [x] sortable results
- [x] links to stock pages
- [x] URL-backed filter state
- [x] reset behavior
- [x] useful empty state

Implemented against a configurable supported universe. URL filters, operators,
sorting, reset, and coverage states are tested. The market-data milestone replaces
runtime demo observations with persisted real daily OHLCV; no saved screens.

### Target Divergence
`5 / 5`

# Market Data Foundation — before deployment

- [x] centralized initial 12-symbol universe
- [x] provider-backed reference metadata
- [x] normalized daily OHLCV adapter
- [x] PostgreSQL persistence and idempotent ingestion
- [x] five-year backfill and incremental refresh
- [x] cached product reads without provider downloads
- [x] EOD/freshness/unavailable presentation
- [ ] production scheduled refresh configured
- [ ] public display and storage permissions confirmed

The daily pipeline uses Twelve Data. Existing metrics/anomaly formulas are
unchanged. Local ingestion is explicit; production scheduling and provider rights
remain deployment prerequisites. Earlier phase descriptions record their original
synthetic-data implementation, not the current runtime source.

# Phase 8 — First Production Deployment / Polish

- [ ] production database works
- [ ] migrations reproducible
- [ ] auth works in production
- [ ] environment variables configured
- [ ] market API failures handled
- [ ] loading states
- [ ] error states
- [ ] empty states
- [ ] responsive layout
- [ ] lint passes
- [ ] typecheck passes
- [ ] tests pass
- [ ] production build passes
- [ ] application publicly deployed

# Phase 9 — Historical Signal Explorer

- [ ] historical event queries
- [ ] similar-condition results
- [ ] event count/sample size
- [ ] historical distributions
- [ ] forward 1D outcome
- [ ] forward 5D outcome
- [ ] percentage positive
- [ ] leakage-safe calculations

This completes a strong V1/V1.5.

# V1 Completion Definition

V1 is complete when users can:

- [ ] sign in,
- [ ] search securities,
- [ ] inspect price history,
- [ ] inspect core quantitative metrics,
- [ ] understand why activity is unusual,
- [ ] maintain a smart watchlist,
- [ ] discover unusual activity,
- [ ] run quantitative screens,
- [ ] inspect similar historical events,
- [ ] use a stable deployed version.

At this point, stop expanding V1 and ship.

# Quick Bolt-On Backlog

- [ ] table sorting improvements
- [ ] metric tooltips
- [ ] watchlist notes
- [ ] multiple watchlists
- [ ] favorite/star symbol
- [ ] 1D / 5D / 20D / 3M toggles
- [ ] SMA state labels
- [ ] anomaly badges
- [ ] recent searches
- [ ] CSV export
- [ ] dark mode
- [ ] responsive table improvements
- [ ] "Why was this flagged?" expandable panel

# V2

## Quantitative Alerts

Examples:

```text
Relative Volume > 2
AND
Daily Return > 4%
```

```text
Return Z-Score > 2.5
```

```text
Price crosses above SMA50
```

## Saved Screens

- [ ] save current screener filters
- [ ] load saved configurations

## Correlation / Comparison Explorer

- [ ] compare multiple securities
- [ ] returns
- [ ] volatility
- [ ] drawdowns
- [ ] correlations

# V3 Candidate

Preferred candidate:

## Backtesting / Historical Strategy Research

Only after the data and metric engine are mature.

Must account for:

- look-ahead bias,
- survivorship bias,
- transaction costs,
- entry/exit timing,
- position sizing,
- corporate actions,
- missing data.

# Explicitly Deferred

- true tick-level streaming,
- brokerage integrations,
- trade execution,
- social network features,
- crypto expansion,
- full options-flow analytics,
- machine-learning price prediction,
- AI buy/sell recommendations,
- institutional order-book analysis,
- complex tax accounting.

# Roadmap Maintenance

Update this file when:

- a phase is completed,
- priorities materially change,
- a feature moves between V1/V2/V3,
- implementation reveals a major dependency,
- scope is intentionally reduced or expanded.

Do not update it for every tiny code change.

## Product UI redesign — redesign/product-ui

- [x] Wide analytical shell and compact navigation
- [x] Shared numeric, activity, availability and session presentation
- [x] Tracked-universe breadth, anomaly-first Market and compact leaders
- [x] Stock analysis hierarchy with prominent chart and visible activity metrics
- [x] Screener workspace and applied URL-condition summary
- [x] Watchlist monitoring summaries and existing-engine activity badges
- [x] Bounded price sparklines, 6M chart range and session inspection
- [x] Focused UI/composition regression tests

This pass does not begin the broader QA-hardening milestone. Public deployment,
provider rights, scheduled refresh, and expansion to 50 stocks remain separately
gated. Historical Signal Explorer is not included. Authenticated watchlist browser
verification remains a manual check; isolated ownership/mutation tests are retained.

### Institutional UI pass — implementation verified

Recomposed Market, Stock Detail, Screener and Watchlists around dense comparison and existing anomaly evidence. Added approved Lightweight Charts rendering, real OHLC candles/volume and accessible session inspection. No analytics or provider behavior changes. Lint, typecheck, 169 tests and Webpack production build pass. Market, Screener and Stock Detail were checked at 360/390/1280/1440/1920px without page overflow. Signed-out Watchlists and sign-in were inspected on mobile; authenticated Watchlist browser regression remains a manual pre-release check. QA hardening and public data-rights verification remain separate milestones.

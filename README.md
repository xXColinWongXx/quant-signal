# QuantSignal

QuantSignal is an end-of-day quantitative market activity monitor that identifies statistically unusual stock behavior and explains why it stands out relative to historical behavior.

> QuantSignal is a research and monitoring project. Anomaly labels are not predictions, rankings are not anomaly labels, and the application does not provide investment recommendations.

## What it does

- **Market discovery:** compare a curated universe of US stocks by daily activity and inspect which existing anomaly rules fired.
- **Stock analysis:** inspect stored price history, interactive charts, quantitative metrics, and the evidence behind each anomaly assessment.
- **Quantitative screener:** filter the same market snapshot with bookmarkable URL conditions and explicit unavailable states.
- **Watchlists:** save stocks to authenticated, user-owned lists and monitor their existing metrics and activity context.

## Why I built it

The goal was to go beyond displaying stock prices and build a reproducible data pipeline: validate provider responses, normalize and persist daily OHLCV, compute transparent metrics, evaluate historical anomaly rules, and make the results inspectable in a usable application.

## Screenshots

Screenshots are intentionally not fabricated. Capture real application states and add them at these paths:

- Market — `docs/screenshots/market.png`
- Stock Detail — `docs/screenshots/stock-detail.png`
- Screener — `docs/screenshots/screener.png`
- Watchlists — `docs/screenshots/watchlists.png`

## Architecture

```text
Twelve Data adapter (server-only)
        ↓
validated daily OHLCV ingestion / incremental refresh
        ↓
PostgreSQL + Drizzle repositories
        ↓
shared metrics → anomaly rules
        ↓
Market · Stock Detail · Screener · Watchlists
```

Provider-specific response handling ends at the adapter boundary. The persisted `DailyBar` and stock-reference contracts are internal, so another provider can replace the adapter without changing the quantitative engine or product routes. Pages read persisted data; they do not call the external provider during rendering. See [Architecture](docs/ARCHITECTURE.md) and [Market Operations](docs/MARKET_OPERATIONS.md).

## Quantitative methodology

The application computes 1D, 5D, and 20D returns; SMA20 and SMA50; relative volume; 20-session realized volatility; return and volume z-scores; and historical context/percentiles. The anomaly engine evaluates the configured historical baselines and rules independently, showing evidence and unavailable reasons instead of hiding insufficient history. Definitions, windows, and limitations are in [Metrics](docs/METRICS.md).

An anomaly describes an unusual historical observation; it does not forecast a future return. A screener ranking only orders the selected metric and does not mean a stock passed an anomaly rule. QuantSignal is not a trading or investment recommendation system.

## Engineering highlights

- Replaceable market-data provider adapter with strict response validation.
- Idempotent OHLCV upserts, bounded incremental refresh, explicit reconciliation, and job leases.
- Last-good observations retained when refreshes fail; safe error codes and visible freshness state.
- Batched PostgreSQL reads for discovery and screening, with the shared analytics pipeline preserved.
- Server-validated authentication and owner-scoped watchlist reads and mutations.
- Interactive charts with keyboard and pointer session inspection.
- Automated tests for metrics, anomaly classification, ingestion safety, auth boundaries, ownership, query behavior, and UI presentation.

## Tech stack

Next.js 16 · React 19 · TypeScript · PostgreSQL · Drizzle ORM · Better Auth · Twelve Data (private/live ingestion only) · Lightweight Charts.

## Run locally

Requirements: Node.js `24.20.0` (`.nvmrc`) and pnpm `11.24.0` (`packageManager` in `package.json`). Use a PostgreSQL database you control. Do not use production credentials for local development.

```sh
nvm install
nvm use
corepack enable
pnpm install --frozen-lockfile
cp .env.example .env.local
```

Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` in `.env.local`. Generate a local secret with `openssl rand -base64 32`; open the exact origin configured in `BETTER_AUTH_URL` (default `http://localhost:3000`). Never prefix secrets with `NEXT_PUBLIC_` or commit `.env.local`.

Then initialize the schema and start the app:

```sh
pnpm db:check
pnpm db:migrate
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Signup and watchlists need the configured PostgreSQL database. To populate the curated universe with live daily data, add a private `TWELVE_DATA_API_KEY` to `.env.local` and run `pnpm market:sync`; the first run backfills history and later runs are incremental. Twelve Data use here is intended for private development. Confirm external display, derived-data, storage, attribution, and exchange permissions before exposing provider-backed data publicly. See [deployment checklist](docs/DEPLOYMENT.md).

Drizzle migrations are checked in under `drizzle/`. `pnpm db:migrate` applies pending migrations to the database in `DATABASE_URL`; it does not create the database. Tests use isolated fixtures/PGlite and do not need production credentials. Synthetic price fixtures are test-only, not an application demo dataset.

## Tests and CI

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm db:check
pnpm build
```

GitHub Actions runs dependency installation, lint, typecheck, tests, migration-history validation, and a production build on pull requests and pushes to `main`. The checks use no production secrets or database.

The production build downloads the configured Google Fonts through `next/font`; a network connection to `fonts.googleapis.com` is required during the build. This execution environment cannot reach that host, so its local production-build result may be unavailable even when code checks pass.

## Limitations

- Daily/end-of-day data, not real time; the latest stored session may lag provider publication.
- A curated 50-stock universe, not the full US market.
- Live ingestion depends on a configured provider key, quota, and network access.
- Public demo data is not included because provider redistribution permission has not been established. The UI must not imply that stale or seeded data is live.
- No predictive model, broker integration, trade execution, or investment advice.

## Future work

Possible later directions, not implemented: a Historical Signal Explorer, saved screeners, EOD alerts, and a larger supported universe. A static/seeded public demo should only be added using data whose redistribution rights are confirmed; it should populate the same PostgreSQL OHLCV pipeline and reuse the existing metrics and anomaly engine.

## License and project presentation

No repository-wide license is currently declared. Before inviting reuse, choose a license that covers the project's own code and separately verify third-party asset/data terms. Lightweight Charts and provider data have their own terms. GitHub description suggestion: **“End-of-day quantitative market activity monitor with explainable anomaly rules, a reusable OHLCV pipeline, and authenticated watchlists.”** Suggested topics: `quantitative-finance`, `market-data`, `nextjs`, `typescript`, `postgresql`, `drizzle-orm`, `financial-data`, `data-visualization`.

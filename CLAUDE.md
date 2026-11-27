# CLAUDE.md

@AGENTS.md

Repository-specific notes for Claude Code. AGENTS.md holds product scope, principles and quantitative-integrity rules; don't restate them here.

## Environment
- Node 24.20.0 (`.nvmrc`), pnpm 11.24.0. The default shell Node may be older: run `source ~/.nvm/nvm.sh && nvm use` before pnpm commands.
- Never read, print or edit `.env.local`. `.env.example` holds placeholders only. `.local/` is a private reference directory and is gitignored.
- `docs/design-references/` holds large reference media (about 267 MB MOV). Don't commit it without asking.

## Commands
- `pnpm lint` · `pnpm typecheck` (runs `next typegen` first) · `pnpm test` · `pnpm db:check` · `pnpm build`. CI (`.github/workflows/quality.yml`) runs all five.
- `pnpm build` downloads Google Fonts through `next/font` and needs network access.
- Never run `pnpm market:sync` or `pnpm db:migrate` unless asked: they hit the provider and the configured database.

## Tests
- Node's built-in runner: `node --test tests/*.test.mjs`, flat `tests/` directory, no Jest or Vitest.
- `tests/helpers/register-tsx.mjs` transpiles TSX and swaps `lib/market-data/batch.ts`, `service.ts` and `lib/stocks/catalog.ts` for `tests/fixtures/*`. UI tests render with `react-dom/server` `renderToStaticMarkup` and assert on markup.
- Database behavior uses PGlite. Tests never need credentials or a real provider.
- New features get semantic tests (edge cases, unavailable states) plus a rendering test where UI changes.

## Code map and boundaries
- `src/lib/metrics`, `src/lib/anomalies`: pure, deterministic analytics with no DB, provider or UI imports. All formulas live here.
- `src/lib/market-data`: Twelve Data adapter (`twelve-data.ts`), ingestion, leases, repository, freshness. Only `scripts/sync-market-data.ts` calls the provider. Pages read PostgreSQL.
- Consumers of the shared engine: `unusual-activity`, `screener`, `daily-brief`, `historical-context`, `education` (interpretation over existing snapshots only), `watchlists` (owner-scoped; the owner ID always comes from the server session).
- `src/app` routes: `/` landing, `/market`, `/stocks/[symbol]`, `/screener`, `/watchlist`, `/learn`, `/learn/glossary`, auth/account, `/design/cinematic/*` (review prototypes, noindex, outside the workspace chrome via `workspace-frame.tsx`).
- The universe is the 50 symbols in `src/lib/stocks/universe.ts`.
- Schema: `src/db/schema.ts`. Migrations are generated into `drizzle/` and never applied automatically.

## Conventions
- Import with the `@/` alias. Explicit `.ts`/`.tsx` extensions are allowed. Match the surrounding file's compact formatting and don't reformat untouched code.
- Styling: Tailwind v4 plus `src/app/globals.css` tokens. CSS modules only for isolated prototypes.
- Before using a Next.js API, check `node_modules/next/dist/docs/` (Next 16.4).
- Landing and demo visuals use labelled synthetic data (`components/landing/demo-data.ts`). Never present it as market data.

## Docs discipline
- A formula, window or threshold change updates `docs/METRICS.md` and its tests in the same change.
- Substantial work gets a plan in `docs/plans/active/`. Move it to `docs/plans/completed/` and update the ROADMAP/README status when it merges.
- Keep README, ARCHITECTURE and ROADMAP consistent with what has shipped.

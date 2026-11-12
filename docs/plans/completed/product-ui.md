# Product UI redesign

Approved scope: compact analytical shell, shared presentation, Market discovery,
stock analysis, screener workspace, watchlist monitoring, existing SVG chart
improvements and bounded sparklines, responsive regression tests, documentation.

Preserve all formulas, thresholds, provider/database/auth behavior, screener
semantics and watchlist mutations. No new dependencies or external setup.
Only data composition additions: bounded history and existing anomaly snapshots.

Separate commit boundaries follow the nine increments above. Tests accompany
implementation; lint, typecheck, full tests and production build close the branch.
Do not commit or push without explicit user authorization.

## Implementation notes

All nine increments implemented without new dependencies or migrations. The shell
and shared components are followed by Market breadth, stock analysis, screener,
watchlist anomaly composition and chart controls. Browser review prompted removal
of duplicate primary coverage copy, a two-column highlight layout, more compact
provenance, and a mobile jump-to-results link.

Verification includes deterministic breadth/date/null tests, bounded previews,
6M month-end clamping, nearest actual session selection, applied-filter summaries,
watchlist anomaly parity and deduplicated loads. Browser checks cover public Market,
stock chart keyboard interaction, mobile overflow, screener and signed-out watchlists.
No account was created or existing user data mutated during visual verification.

## Verification on 2026-10-23

The existing uncommitted implementation was reviewed and preserved. Follow-up
review corrected the chart date domain when a leading/trailing close is missing,
and removed leftover oversized coverage spacing. Lint, typecheck, all 160 tests,
and `pnpm exec next build --webpack` passed. No new dependency was installed.

Production browser review verified Market breadth/flagged results, mobile AAPL
6M selection and ArrowLeft inspection, applied screener URL state, and table
containment at mobile and desktop widths. The temporary viewport was reset.
Authenticated watchlist visuals still need a signed-in manual pass; isolated
watchlist integration tests cover ownership/mutations and anomaly parity.
Touch was implemented through pointer handlers, but physical-device testing is
still advisable. The current stored session remains visibly stale; this branch
does not ingest or fabricate newer market data.

## Manual review

Run `pnpm dev`, then check `/`, `/stocks/AAPL`, `/screener?return20d=5`, and
`/watchlist`. Verify all four chart ranges, keyboard slider movement, date/close
readout, expandable evidence, filter application/reset/sort URL persistence,
and signed-in watchlist badges/CRUD. Check 360–390px and desktop widths; tables
should scroll inside their panels rather than widening the page.

## Ordered commit commands (not executed)

Review `git diff` before staging. These groups enumerate the changed files.
Shared visualization primitives are staged before pages that import them.

```sh
git branch --show-current
git status --short
git diff --check

git add src/app/globals.css src/app/layout.tsx src/components/navigation.tsx src/components/stock-search.tsx src/app/account/page.tsx src/components/auth/auth-form.tsx
git commit -m "refactor(ui): establish the analytical workspace"

git add src/components/market src/components/market-data-notice.tsx src/lib/market-data/chart-history.ts
git commit -m "refactor(ui): unify market data presentation"

git add src/lib/unusual-activity/breadth.ts src/lib/unusual-activity/query.ts src/components/unusual-activity/overview.tsx src/components/unusual-activity/dashboard.tsx src/components/unusual-activity/market-leaders.tsx src/components/unusual-activity/reasons.tsx
git commit -m "feat(market): redesign the discovery workspace"

git add 'src/app/stocks/[symbol]/page.tsx' src/components/stock-anomalies.tsx src/components/stock-metrics.tsx
git commit -m "feat(stocks): redesign the analysis workspace"

git add src/app/screener/page.tsx src/components/screener/filter-form.tsx src/components/screener/results-table.tsx src/components/screener/applied-filters.tsx
git commit -m "feat(screener): redesign the filtering workspace"

git add src/app/watchlist/page.tsx src/components/watchlists/management.tsx src/components/watchlists/stock-table.tsx src/lib/watchlists/rows.ts
git commit -m "feat(watchlists): surface monitored activity"

git add src/components/price-chart.tsx src/lib/market-data/prices.ts
git commit -m "feat(charts): add six-month range and session inspection"

git add src/app/loading.tsx src/app/error.tsx src/app/screener/loading.tsx src/app/watchlist/loading.tsx tests/product-ui.test.mjs
git commit -m "test(ui): cover redesigned product workflows"

git add docs/ARCHITECTURE.md docs/PRODUCT_VISION.md docs/ROADMAP.md docs/plans/active/product-ui.md
git commit -m "docs: document the product UI redesign"

git status --short
git log -9 --oneline
```

Only when ready to publish:

```sh
git push -u origin redesign/product-ui
gh pr create --base main --head redesign/product-ui --title "feat: redesign the quantitative market workspace" --body "Redesign the shell, Market, stock analysis, screener, and watchlists. Reuse existing analytics with bounded sparklines, breadth presentation, and accessible six-month chart inspection. Validation: lint, typecheck, 160 tests, Webpack production build, and public-page desktop/mobile browser checks. No formula, threshold, provider, database, authentication, or mutation behavior changes."
```

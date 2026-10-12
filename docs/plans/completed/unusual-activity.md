# Unusual Activity discovery

Implemented on feature/unusual-activity. No automatic commits, pushes, PRs,
schema changes, database writes, new dependencies, or external setup.

## Scope and decisions

Replace the Market homepage placeholder with a public, dynamic discovery scan.
Use the full existing 12-stock search catalog, not the search-result limit.
Load each unique symbol once, calculate shared metrics and anomalies from full
history at its latest supplied date, and include only engine `flagged` snapshots.
Do not alter thresholds or fixtures to create findings. Preserve signed values,
unavailable reasons, partial rule coverage, analysis dates, and provider failures.

Default ranking is absolute return z-score descending. Users may instead rank by
absolute 1D return, signed 20D return, relative volume, signed volume z-score,
annualized realized volatility, or alphabetical symbol. Missing values sort last;
ties sort alphabetically. No composite score or full screener is introduced.

Results show price, company, returns, relative volume, both z-scores, volatility,
engine labels, observed values, thresholds, baseline descriptions, and stock links.
Partial-data coverage remains visible even when a stock qualifies. Total provider
failure uses an error state, never the no-results state. Missing history is not a
provider failure and does not count as successfully ruling out unusual activity.

## Current data limitations

AAPL/MSFT have synthetic closes through 2026-10-02, enough for two price rules.
They currently trigger neither. Ten other catalog names lack history; every
symbol lacks volume. The initial dashboard therefore correctly shows zero flagged,
two partly evaluated, zero fully evaluated, ten unavailable, and zero failed loads.
This is not a live market scan. Populated-result tests inject isolated fixtures.

## Validation

- `pnpm lint`: passed.
- `pnpm typecheck`: passed.
- `pnpm test`: 99 passed, including 17 new discovery tests.
- `pnpm build`: failed to fetch the existing Google Fonts in the restricted environment.
- `pnpm exec next build --webpack`: passed with network permission for those fonts.
- Production browser smoke check: homepage counts, demo date, no-results message,
  coverage expansion, refresh control, and AAPL analysis link verified. The stock
  page finished loading its unchanged chart, metrics, and anomaly context.
- Populated cards rendered with real React/Next Link in tests, including missing
  volume and custom engine threshold explanations. Sorting tested as a pure helper.
- No browser test of populated cards was possible with the unchanged default
  source because it currently has no flags. No application fixtures were altered.
- Temporary production server used dummy DB/auth settings and was stopped.

## Manual test

1. Run `pnpm dev` and open `/`. Expect Unusual Activity and the demo-data notice.
2. Confirm counts: 0 flagged, 2 with some rules evaluated, 0 with all rules, 12
   catalog securities. The coverage text should report 10 unavailable and 0 failed.
3. Expand catalog coverage: AAPL/MSFT should have 2/4 rules evaluated and missing
   volume; other names should have 0/4 and insufficient history.
4. Follow AAPL's link to its existing stock analysis; navigate back to Market.
5. Click Refresh activity. The same fixed data should produce the same results.
6. Check narrow-screen layout. Coverage should wrap without horizontal overflow.
7. Run `pnpm test` to exercise populated results, alternative sorting, missing
   quotes, partial/full provider failures, and unchanged engine qualification.

## Ordered separate commits

Run from the repository root, one group at a time; stop on failure. Skip a group
already committed during implementation. No coding or pushing is needed between
these groups. Preserve the individual commits when merging.

```bash
# 1. Data assembly
git add src/lib/stocks/catalog.ts src/lib/unusual-activity/query.ts tests/unusual-activity-query.test.mjs
git commit -m "feat(discovery): assemble unusual activity data"

# 2. Ranking
git add src/lib/unusual-activity/sorting.ts tests/unusual-activity-sorting.test.mjs
git commit -m "feat(discovery): rank results by explicit metrics"

# 3. Explanations
git add src/lib/unusual-activity/formatting.ts src/components/unusual-activity/reasons.tsx
git commit -m "feat(discovery): explain anomaly reasons"

# 4. Cards
git add src/components/unusual-activity/dashboard.tsx
git commit -m "feat(discovery): add sortable activity cards"

# 5. Homepage and states
git add src/app/page.tsx src/app/loading.tsx src/app/error.tsx src/components/unusual-activity/overview.tsx src/components/unusual-activity/retry.tsx
git commit -m "feat(discovery): add dashboard coverage and recovery states"

# 6. Integration/render tests
git add tests/unusual-activity-integration.test.mjs tests/unusual-activity-ui.test.mjs
git commit -m "test(discovery): verify qualification and rendered results"

# 7. Documentation
git add docs/ARCHITECTURE.md docs/ROADMAP.md docs/plans/completed/unusual-activity.md
git commit -m "docs: document unusual activity discovery"

git status --short
git log --oneline -7
```

After local testing and review, push once and open a PR:

```bash
git push -u origin feature/unusual-activity
gh pr create --base main --head feature/unusual-activity --title "feat: add unusual activity discovery" --body "Replace the Market placeholder with an anomaly-driven discovery dashboard, explicit metric ranking, explanations, and coverage states. Preserve the unchanged demo data and honest no-results state. Validation: lint, typecheck, 99 tests, Webpack production build, and production browser checks. Default build was blocked by Google Fonts network access. No migration or new setup required."
```

Merge with a merge commit to retain individual commits. Next: resolve review
findings and merge this milestone before beginning the separate screener phase.

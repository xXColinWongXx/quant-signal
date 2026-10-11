# Historical normalization and anomaly engine

Implemented on feature/anomaly-engine after the user approved the conventions
below. No commits, pushes, or external database changes were performed.

## Decisions

- Return z-score: 60 prior simple daily returns, sample deviation, 62 closes.
- Volume z-score: 20 prior volumes, sample deviation, 21 volume observations.
- Percentiles: midpoint empirical rank, 0–100; exact ties split their rank.
- Volatility percentile: 60 prior rolling 20-return volatility values, 81 closes.
- All baselines exclude the evaluation session; full windows required.
- Zero deviation makes a z-score unavailable, not zero or infinity.
- Rules: absolute return z >= 2, volume z >= 2, relative volume >= 2,
  volatility percentile >= 80. Thresholds/configuration validated and adjustable.
- Relative volume retains its existing fixed 20-session baseline.
- Strong Momentum deferred until defined. No dashboard, screener, alerts, AI,
  watchlist redesign, new packages, external setup, or database migration.

## Completed increments

1. Shared sample deviation and prior-history baselines, with tests.
2. Return/volume z-scores and unavailable type, with formula tests.
3. Percentile helper and volatility normalization, with tests.
4. Configurable classification with evidence and partial coverage, with tests.
5. Minimal stock-page presentation using the full supplied history.
6. Integration and edge-case tests.
7. Metric definitions, architecture, roadmap, and this completion record.

## Validation

- Lint and typecheck passed.
- Full suite: 82 passed (23 new anomaly tests).
- Default `pnpm build` failed because Turbopack cannot bind a worker port in this
  validation environment. `pnpm exec next build --webpack` passed.
- Built-app browser smoke check with dummy DB/auth settings: AAPL displays
  incomplete coverage (2/4), -0.01 return z-score and 53.33 volatility percentile;
  volume rules are unavailable. Switching chart to 1Y leaves anomalies unchanged.
  NVDA displays unavailable coverage (0/4). Temporary server/tab stopped afterward.
- Pure engine check: MSFT -0.49 return z-score, 46.67 volatility percentile.
- No fixture currently triggers a price-based rule at the latest date. Tests
  exercise triggered conditions and full volume behavior without inventing data
  for the app. AAPL/MSFT data remains synthetic.

## Manual test

Run `pnpm dev`, open `/stocks/AAPL`, and inspect Historical activity context.
Check the values and 2/4 coverage above; change chart timeframes without changing
anomaly values. Open MSFT and compare its values. Open NVDA and verify 0/4 coverage
with unavailable explanations. Rule thresholds, baseline lengths, and the demo
notice should be visible. Run `pnpm test` to check triggering fixtures, missing
history, zero variance, threshold boundaries, and future-data exclusion.

## Ordered commits

Run in order from the repository root. Skip any group already committed. No
coding or pushes are necessary between commits; stop on a failed command.

```bash
git add src/lib/metrics/statistics.ts src/lib/metrics/volatility.ts src/lib/anomalies/baselines.ts tests/anomaly-baselines.test.mjs
git commit -m "feat(anomalies): add prior-history baselines"

git add src/lib/anomalies/types.ts src/lib/anomalies/z-scores.ts tests/anomaly-z-scores.test.mjs
git commit -m "feat(anomalies): calculate return and volume z-scores"

git add src/lib/anomalies/percentiles.ts tests/anomaly-percentiles.test.mjs
git commit -m "feat(anomalies): add historical percentile ranks"

git add src/lib/anomalies/index.ts tests/anomaly-classification.test.mjs
git commit -m "feat(anomalies): classify activity with transparent reasons"

git add src/components/stock-anomalies.tsx 'src/app/stocks/[symbol]/page.tsx'
git commit -m "feat: show stock anomaly context"

git add tests/anomaly-integration.test.mjs
git commit -m "test(anomalies): verify history safety and integration"

git add docs/METRICS.md docs/ARCHITECTURE.md docs/ROADMAP.md docs/plans/completed/anomaly-engine.md
git commit -m "docs: define anomaly rules and baseline conventions"

git status --short
git log --oneline -7
```

After local testing and review:

```bash
git push -u origin feature/anomaly-engine
gh pr create --base main --head feature/anomaly-engine --title "feat: add historical anomaly engine" --body "Add configurable prior-history z-scores, volatility percentiles, and four transparent anomaly rules with stock-detail context. Preserve unavailable states and incomplete coverage. Validation: lint, typecheck, 82 tests, Webpack production build, and production-page browser checks. Default Turbopack build is blocked by an environment worker-port restriction. No migration or external setup required."
```

Use a merge commit to preserve the separate commits. Next: review and merge this
milestone before planning the unusual-activity dashboard on its own branch.

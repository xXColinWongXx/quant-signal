# Initial quantitative engine

Scope: 1D/5D/20D simple returns, SMA20/SMA50, relative volume against the prior
20 observations, and annualized sample volatility of 20 simple returns ending
at the evaluation date. Volatility needs 21 closes and uses sqrt(252).

Approved conventions: copy/sort observations; reject duplicate dates; never
skip, pad, or invent sessions; unavailable results for affected windows with
missing/invalid values. Require an explicit evaluation observation. No exchange
calendar is inferred. The caller supplies a consistent close-price basis.

Current data: synthetic AAPL/MSFT close-only fixtures; no real market API or
volume. Keep relative volume unavailable on those pages. No external setup.

Commit stages (do not automatically commit):
1. Returns and moving averages, shared types/history rules, focused tests.
2. Relative volume and volatility, focused tests.
3. Stock-page metric panel and aggregator using the full history.
4. Edge-case tests, finalized metric definitions, Phase 3 status, validation.

No z-scores, anomalies, screener logic, alerts, or database changes.

## Completion and validation

All four stages are complete. No dependencies, database tables, environment
variables, or external APIs were added. Scope remains limited to Phase 3.

- Six return/moving-average tests and six volume/volatility tests.
- Three provider/aggregator tests and fourteen numerical/history edge tests.
- 42 tests pass across the repository (29 new metric tests).
- Lint and typecheck pass.
- Production build passes with `pnpm exec next build --webpack`, the previously
  validated fallback for the agent environment's Turbopack restrictions.
- Browser checked AAPL metric values, unavailable relative volume, formula
  explanations, unchanged metrics after 1M -> 1Y chart selection, and NVDA's
  seven unavailable metrics after navigating through stock search.

## Separate commits

No commits or staging were performed by the agent. From the repository root,
the following groups can be committed in sequence. All files belong to exactly
one group; each stage includes its focused tests.

```bash
# 1. Returns and moving averages
git add tsconfig.json src/lib/metrics/types.ts src/lib/metrics/history.ts \
   src/lib/metrics/returns.ts src/lib/metrics/moving-averages.ts \
   tests/metrics-returns.test.mjs
git commit -m "feat(metrics): add returns and moving averages"

# 2. Relative volume and volatility
git add src/lib/metrics/relative-volume.ts src/lib/metrics/volatility.ts \
   tests/metrics-volume-volatility.test.mjs
git commit -m "feat(metrics): add relative volume and volatility"

# 3. Stock-page integration
git add src/lib/metrics/index.ts src/components/stock-metrics.tsx \
   src/lib/market-data/prices.ts 'src/app/stocks/[symbol]/page.tsx' \
   tests/metrics-integration.test.mjs
git commit -m "feat: display stock detail metrics"

# 4. Edge cases and documentation
git add tests/metrics-edge-cases.test.mjs docs/METRICS.md docs/ROADMAP.md \
   docs/plans/completed/quant-metrics.md
git commit -m "test(metrics): cover history and numerical edge cases"

git push -u origin feature/quant-metrics
gh pr create --base main --head feature/quant-metrics \
   --title "feat: add initial quantitative metrics" \
   --body "Add provider-independent returns, moving averages, relative volume, and annualized volatility with stock-page display. Explicit unavailable states and 29 new deterministic tests cover window boundaries, missing data, and look-ahead protection. Lint, typecheck, all 42 tests, and webpack production build pass. Demo prices remain synthetic; no volume is fabricated."
```

## Local review

Run `nvm use`, `pnpm lint`, `pnpm typecheck`, and `pnpm test`.
Run `pnpm dev`, then visit `/stocks/AAPL` or `/stocks/MSFT` and scroll to Core
metrics. Confirm six numeric values and unavailable relative volume. Switch the
chart timeframe; metrics must not change. Expand Calculation details. Search for
NVDA to verify all seven metrics are unavailable rather than zero.

As of the fixed AAPL demo date 2026-10-02, expected display values are:
1D +0.04%, 5D -0.06%, 20D -4.00%, SMA20 $201.82, SMA50 $199.47, volatility 4.11%.
These values describe only the synthetic fixture, not AAPL's actual market data.

# Quantitative screener — completed

Scope: reusable explicit filters over the existing catalog and shared metric/anomaly
snapshots. No saved screens, schema changes, dependencies, credentials, or provider
changes. Implementation uses all query rows, not just flagged securities.

## Commit increments

1. `feat(screener): define filters and URL parsing` — filters.ts and parser tests.
2. `feat(screener): evaluate filters and sort matching stocks` — evaluate.ts and evaluator tests.
3. `feat(screener): add sortable metric results table` — results-table.tsx.
4. `feat(screener): sync filter controls with URL state` — filter-form.tsx.
5. `feat(screener): connect page and data coverage states` — screener page/loading/error.
6. `test(screener): cover URL and results integration` — integration tests, extracted
   TSX test loader, existing unusual-activity test switched to that shared loader.
7. `docs: document screener behavior and data limits` — architecture, metrics,
   roadmap, and this completion record.

No commits or pushes were performed by the agent.

## Validation

- Lint and typecheck passed.
- Full test suite: 117 passed, zero failures/skips. Includes eight-filter integration
  using injected volume-capable history; application fixtures were not modified.
- Default `pnpm build` failed downloading existing Google Fonts under network
  restrictions. `pnpm exec next build --webpack` passed with network access.
- Built application browser smoke test: full 12-symbol catalog, numeric filter
  submission returning AAPL/MSFT, price sorting retaining filters, volume filter
  producing no matches with explicit coverage warning, reset restoring catalog.
- Temporary server used dummy database/auth configuration and was stopped.

## Manual verification

1. Run `pnpm dev`; visit `/screener`. Expect 12 catalog entries with explicit missing
   metrics, AAPL/MSFT sample prices, and the demo-data notice.
2. Apply 20D return >= -100. Expect two matches and ten incomplete evaluations.
3. Sort Price twice; verify direction and URL change while filters remain applied.
4. Copy/reload the URL; verify controls and results are reproduced.
5. Add relative volume >= 2. Expect no matches and 12 incomplete evaluations.
6. Reset all; expect blank filters, symbol ascending, and all 12 entries. Also edit
   a field without applying and reset to check that unsent edits are discarded.
7. Try `/screener?return20d=oops`; expect a validation alert and no results table.
8. Follow AAPL to the existing stock detail page. Check keyboard navigation and
   horizontal table scrolling on a narrow viewport.

## Semantics and limits

All active conditions use AND and raw unrounded values. Percentage thresholds are
converted to decimals, z-scores stay signed, and default numeric comparison is >=.
SMA Above is strict >; At or below includes equality, with matching quote/metric
dates required. Missing active metrics never pass; inactive missing metrics do not
exclude a row. Incomplete evaluation takes precedence over another false condition
in coverage counts. Unavailable sort values stay last, ties use symbol order.
Invalid/duplicate/unknown parameters block results. Native GET forms may retain
blank/default parameters; sort links serialize equivalent compact URLs.

Current universe: catalog AAPL, AMZN, AMD, BRK.B, GOOGL, JPM, META, MSFT, NFLX, NVDA,
TSLA, V. Only AAPL/MSFT have synthetic price history; none has volume history.
Volume filters are implemented and tested but cannot yield matches with this source.
No live-market claim is made. The next roadmap phase is deployment readiness/polish.

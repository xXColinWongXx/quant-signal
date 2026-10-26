# Institutional UI composition

Approved: a complete frontend composition and visualization pass on `redesign/institutional-ui`; no changes to formulas, thresholds, providers, storage, authentication, ownership or screener evaluation.

Design: graphite surfaces, restrained teal identity, amber anomaly evidence, consistent financial typography. Compact navigation; a session strip and comparison-first Market; a bounded chart beside evidence on Stock Detail; aligned metrics; compact Screener and Watchlist workspaces. Motion supports interaction and respects reduced-motion preferences.

Increments: shell/tokens; Market composition; Lightweight Charts integration; stock analysis/metrics; Screener; Watchlists; responsive/accessibility; tests/documentation. No commits or pushes without explicit instruction.

Chart dependency approved by user: `lightweight-charts`. Client-only rendering of our supplied history; retain package license and display NOTICE plus TradingView link. No external chart/data service. Preserve gaps and missing volume. No invented intraday observations or interpolated prices. Accessibility includes text inspection and price table.

Verification: tests alongside changes; lint, typecheck, complete suite and production build; rendered checks at 1280/1440/1920 and 360/390 widths. Public licensing of provider data remains separate.

Session wording must distinguish a stored session from a verified exchange-calendar expectation. October 23 is the preceding Friday on Sunday October 25, 2026. This pass does not implement or pretend to have a trading calendar.

## Completion evidence

- Lint and typecheck passed; full suite: 169 passing tests.
- Production build: `pnpm exec next build --webpack` passed.
- Browser checks: Market, Screener and Stock Detail at 360, 390, 1280, 1440 and 1920px; no page-level horizontal overflow. Tables scroll within their regions.
- Verified 6M candles and keyboard session inspection; 20D screener threshold and sort persist in the URL.
- Signed-out Watchlists and sign-in reviewed on mobile. Signed-in browser mutations require a user session; isolated database/auth ownership tests pass.
- Remaining limits: daily/EOD only, no exchange-calendar implementation added, no SMA overlay, no new data permissions granted.
- Existing commits are preserved; remaining changes are deliberately uncommitted.

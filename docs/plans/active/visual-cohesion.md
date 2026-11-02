# Visual cohesion — frozen V1

## Audit

The rendered Market header and forest session strip compete for attention; three independently bordered sage highlights add another surface treatment. Desktop titles grow with viewport width rather than revealing more data. Security links, labels and company names have different styles in ranking, activity and research tables. Screener guidance separates filters from results; quiet diagnostics look like another primary panel. Stock chart/metrics already share a column and should retain that structure.

## Shared rules

Preserve Field Notes colors and current interactions. Typography roles: 13px metadata/diagnostics, 14px body/control/security links/table values, 16px section headings, 18px metric values, 24px session summary, 32px page/quote. Financial values use tabular numerals. Titles do not grow with monitor width. Use 20px workspace gaps, compact header rhythm, 16–48px responsive outer gutters. Primary security identity is a neutral link with a consistent company line; color communicates movement, warnings and actual flags.

## Logical increments

1. Shared type/spacing/surface and interaction rules.
2. Shared security identity and quiet activity labels across Market, Screener and Watchlists.
3. Page composition: compact titles, integrated research/help, proportional chart and evidence.
4. Regression validation and responsive/cross-route review.

No calculations, thresholds, data/provider/DB/auth logic or filter evaluation changes. No new dependencies, indicators or features. Retain explicit dates, missing values, data warnings, keyboard links, chart inspection and reduced-motion behavior.

## Verification — 2026-11-01

- Lint, typecheck, all 179 tests, Webpack production build and `git diff --check` passed.
- Market, KO Stock Detail, Screener and signed-out Watchlists checked at 1280, 1440, 1920, 360 and 390px: no page-level horizontal overflow. Tables intentionally retain internal horizontal scrolling.
- Visually inspected the wide Market, 1280px filter editor, 1440px stock/filtered research workspace and mobile Market/add flow.
- Exercised 6M, candlesticks and keyboard chart inspection; opened Add to watchlist and verified its signed-out message; navigated Watchlists → Screener, applied 20D return ≥ 10 (11 matches), opened ADBE and returned to Market.
- Corrected two composition issues found during review: an open mobile watchlist control compressed company identity; collapsed desktop filters reserved an empty side column. Both are layout-only corrections.
- New tests verify shared identity links/full company names, actual flag markers and explicit unavailable/incomplete activity labels. Existing tests continue to cover filter/ranking/metric behavior.

Limits: no authenticated browser session was available, so actual watchlist save/mutation and authenticated visual review remain manual. No refresh/ingestion was run; the stored Oct 23 session and freshness warnings remain explicit. Local Turbopack encountered an HMR panic; preview and production validation used Webpack without changing repository configuration. This is not a claim that the Turbopack issue is fixed.

Manual review: `/market` → flagged stock → chart keyboard/range controls → sign in and add to a disposable watchlist → `/watchlist` → `/screener` → apply/reset filters → another stock → Market. Repeat narrow-screen table scrolling and expanded watchlist controls on a physical touch device. Landing and authentication retain their existing editorial structure; analytical routes use the restrained shared type scale.

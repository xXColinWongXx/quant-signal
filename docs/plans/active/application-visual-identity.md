# Application visual identity

Branch: redesign/application-visual-identity. No commits/pushes authorized.

## Audit and references

Rendered landing, Market, stock analysis, Screener, Watchlists (signed out), Learn, glossary, sign-in, sign-up and account redirect. Before captures: /tmp/qs-identity. Account and populated watchlists require an existing authenticated session; do not fabricate production accounts.

The dominant problem is composition: a marketing illustration disconnected from the product; stacked instructions before the stock chart; repeated metric disclosures inside controls and table headers; education as a long row of cards; auth as an unrelated editorial poster. The 20-pattern audit found unnecessary numbering, eyebrows, aggressive tracking, serif/italic marketing, repetitive lines and cards, tonal green/beige nesting, verbose metadata, and decorative contour complexity. No need to invent problems with gradients, ASCII, grain or icon boxes. Preserve numeric alignment, true ranks, table separators and functional state markers.

Public references reviewed: Koyfin custom-dashboard product screenshot (adjacent tables/charts, compact persistent navigation); TradingView layout/watchlist documentation (chart-first task grouping); Observable Plot introduction (explicit domains, overlap limitations, marks tied to actual observations). No paid or logged-in reference application was accessed.

## Three directions

1. Research desk: monochrome, dense, table-led. Strong scanning but too terminal-like and education remains secondary.
2. Visual market atlas: plot-led discovery throughout. Effective comparison, but forcing plots onto auth/reference/monitoring would be decorative.
3. Evidence workspace (selected): ink/white, blue selection, green/red price direction, amber anomaly/warning. Task-specific compositions under one quiet shell. Market uses a real comparison plot, stocks pair chart with interpretation, education opens with a manipulable example, reference uses a reading index.

Reject decorative branding and artificial density. Use Geist throughout; tabular numerals without code-like prose. White analytic surfaces against a cool neutral workspace, restrained boundaries only for controls and tables. Desktop research widths differ from reading/auth widths. No gradients, new libraries or fabricated live examples.

## Increments

- Shared tokens, navigation and route-aware workspace structure; retire old landing styling/artwork.
- Landing and Learn: reusable synthetic baseline laboratory; preserve canonical definitions and existing lesson anchors.
- Market: actual current-session return-deviation/relative-volume plot, deterministic priority by existing evidence, accessible stock selection, compact switchable rankings.
- Stock: chart-first with adjacent guided interpretation and baseline visuals; preserve existing historical-context implementation and honest links.
- Screener/watchlists: task-oriented control and monitoring layouts; preserve URL and ownership semantics.
- Auth/account/status surfaces: coherent, focused, usable layout.
- Regression tests, responsive rendered review, full validation.

## Integrity

Brief ordering is the only authorized selection change: among currently flagged comparable securities, absolute return deviation descending, then relative volume, then symbol; new/persistent/cleared state remains engine-derived. No composite score or new anomaly threshold. All compared plot points must share the selected session; missing values are excluded with a count. Display axes expand to the observations, never clip outliers or invent a distribution.

Existing historical-context code is already implemented, contrary to the brief's assumption; retain it without adding explorer functionality. Freshness, provider, auth, database and metric formulas remain unchanged.

## Rendered review and corrections

Reviewed actual local pages at 1440, 1280, 768 and 390 pixels. Research layouts use desktop width; reference and authentication layouts retain readable line lengths. Mobile tables retain horizontal scrolling and their existing pinned security column. Screenshots are in `/tmp/qs-identity/` (before/after landing, Market, Stock Detail, Screener, Learn, glossary, signed-out Watchlists and authentication).

Corrections from rendered review:
- Fixed an SVG title hydration mismatch by emitting one text child.
- Made the comparison plot's coordinate width respond to its container so mobile points remain legible rather than shrinking a desktop drawing.
- Kept the mobile stock quote on its own full-width row; the initial flex layout compressed it between the symbol and watchlist action.
- Changed persistent-activity copy from ambiguous “New” to “Additional condition” when an additional rule fires.
- Grouped screener criteria into keyboard-operable tabs, keeping inactive controls in the same GET form. Invalid controls reveal their category before showing validation.
- Separated table definition links from sort labels.
- Corrected a hidden line-break joining two landing headline words.
- Made root loading copy route-neutral instead of labeling stock navigation “Market.”

Manually exercised: combined return/volume filters, no-results and invalid-query states; keyboard category navigation; map selection to Stock Detail; search to AAPL; NVDA chart 1M/6M and keyboard inspection; CRM unflagged state; signed-out add-to-watchlist prompt; Learn-to-glossary anchor; price/volume teaching tabs. Clean Market navigation had no browser errors after the hydration correction. Dates reflected the actual stored Nov 24 session at final review; no ingestion was performed by this redesign.

## Performance and validation

No dependencies added. No provider, persistence, authentication, metric formula or anomaly threshold changes. The Market projection consumes already-loaded report rows; it does not read history again. Small visuals are SVG, not additional chart-library instances. Removed the old landing canvas/artwork and approximately 2,000 lines of obsolete landing CSS.

A local deterministic microbenchmark of projection plus briefing priority over 50 fixture rows, after 1,000 warmups and across 10,000 iterations, averaged 0.0134 ms per pair. This isolates the new presentation assembly and is not an end-to-end page-load claim. No controlled production before/after latency baseline was available.

Lint and typecheck passed; 275 tests passed, including seven new projection, priority, education and filter-presentation checks. `pnpm build` was attempted twice but Turbopack could not bind its build-worker port in this execution environment (`Operation not permitted`). `pnpm exec next build --webpack` completed successfully, including type validation and static generation. The normal Turbopack command still needs a local unrestricted run before merge; do not represent it as passing.

## Remaining review boundaries

- No authenticated browser session was available. Signed-in account and populated/empty watchlist visual checks remain manual; isolated PostgreSQL/auth/ownership tests passed. No account or real watchlist was created or modified.
- Live data had anomalies. Zero-anomaly, missing-data and failed-provider states are covered by existing tests, not a manipulated production database screenshot.
- Overlapping plot observations remain possible; the labeled selection menu provides exact access. Missing or mixed-session observations are excluded explicitly, never drawn as zero.
- Historical Context already existed and remains intact. No explorer functionality was added.
- Long reference pages remain intentionally scrollable; reading indexes and methodology disclosures provide navigation.

## Manual acceptance

1. `/`: manipulate both synthetic examples; open Market.
2. `/market`: inspect selected points and exact values; use stock menu, rankings, sorting and session-change disclosure. Rankings alone must not imply a flag.
3. `/stocks/NVDA` and `/stocks/CRM`: compare flagged/unflagged evidence for the current stored session; change 1M/3M/6M, line/candles; inspect with keyboard and pointer. Actual flags can change as persisted data updates.
4. `/screener`: combine Performance and Activity criteria; apply, reload/bookmark and sort. Verify `/screener?return1d=10000` and `/screener?return1d=invalid`.
5. `/watchlist`, `/sign-in`, `/sign-up`, `/account`: inspect signed-out handling, then sign in locally and inspect populated/empty lists and account. Exercise existing mutations with your disposable test list.
6. `/learn` and `/learn/glossary#returnZScore`: use interactive examples and canonical definition links.
7. Repeat the main routes at 390px; check table scrolling, chart controls, search and navigation.

## Suggested commit boundaries (not executed)

1. `refactor(ui): establish the evidence workspace` — shared CSS, layout, frame, loading.
2. `feat(learn): introduce an interactive baseline lab` — new shared synthetic laboratory.
3. `feat(home): rebuild the product introduction` — new landing composition and removal of obsolete artwork/styles.
4. `refactor(learn): connect lessons and metric references` — Learn, glossary, metric-help.
5. `feat(market): compare current activity visually` — projection, plot, Market composition, rankings and session presentation.
6. `fix(brief): prioritize exceptional current evidence` — deterministic priority and compact briefing presentation.
7. `refactor(stocks): connect charts and analytical evidence` — stock hierarchy, guided analysis, baseline rails, chart palette and provenance.
8. `refactor(screener): group research conditions` — category tabs, applied conditions and workspace.
9. `refactor(account): unify monitoring and account entry` — Watchlists, authentication and account layouts.
10. `test(ui): cover the evidence workspace` — new deterministic regression tests.
11. `docs: record visual identity decisions and review` — this plan and review limitations.

Review each staged diff before committing. The foundation includes shared styles consumed by later increments, so evaluate the completed branch as a whole. Do not push or open a PR until the local standard build and authenticated visual checks are complete.

# Session Archive design language — site-wide rollout

The rules are in `docs/DESIGN_LANGUAGE.md`. Decisions (27 Nov 2026): paper on stage, strict monochrome, shared foundation first and then page by page, with a rendered review after each phase. No quantitative logic, routes or data semantics change.

## Phase 1 — shared foundation (done, awaiting review)

- Tokens in `globals.css` resolve to ink, graphite, gray, silver and paper. The Tailwind slate/teal/red/amber/green/blue scales are remapped to the same scale, and all radii are 0. Existing class names remain, so tests and components did not change.
- The stage header (`layout.tsx`, `navigation.tsx`) matches the landing: wordmark with `✳`, silver text links with an underline for the current page, hairline search on the stage with results on paper, and text account links.
- `.workspace-main` is a paper sheet inset on the stage. The footer is on the stage.
- Panels, cards and tinted boxes become top-ruled regions. Inputs are bottom-ruled. Primary actions are square ink blocks. Tables use hairline rules, no fills, and a paper-shade hover.
- Signs and flags are typographic. Positive and negative values are ink with their printed sign, and flag labels are full-weight ink.
- Charts: the Lightweight Charts theme is paper, ink and silver (up candles hollow, down candles filled, monochrome volume). Activity-map flags are solid ink and the rest are hollow gray. The breadth bar runs ink → gray → silver → shade.
- Validation: lint, typecheck, 276 tests and build pass. Reviewed Market, Stock Detail, Screener, Learn and sign-in at 1440 px, and Market at 390 px (no overflow).

## Phase 2 — Market (done, awaiting review)

- `/market` breaks out of the default sheet (`data-page=market`). It opens on the stage with:
  - a dateline: tracked universe, session date, stock count, Daily / EOD and a text "Reload results"
  - a display `Market` headline
  - the flagged count as a large reading, with the breadth counts as annotation
  - the **session field**: one mark per tracked stock's stored 1D return on the newest analysis session, lowest to highest, above or below a hairline baseline. Engine-flagged marks are paper and the rest are gray. Hovering a mark names it. The marks build on load, and motion is skipped with reduced motion.
- The field uses `sessionReturns()` in `src/lib/unusual-activity/breadth.ts`, a descriptive helper with exactly the same eligibility as `universeBreadth()`. It has its own test. No metric, rule or query changed.
- A paper sheet follows:
  - The Brief is a dated note with four large transition counts. The lead story has a left rule and a large symbol.
  - The activity map has hairline axes, solid flags and an inspection margin column.
  - Session leaders are large-type expandable categories with ranked rows.
  - The unusual-activity table and the reference/coverage footer follow.
  - Every disclosure uses `+` / `−`.
- Removed the legacy Market CSS (pulse, ranking board, discovery grid, activity map, brief layout).
- Validation: 1440 × 900 and 390 × 844 with no overflow. 50 marks and 34 flagged marks match the report. Reload works and there are no console errors. Lint, typecheck, 277 tests and build pass.

## Phase 3 — Stock Detail (done, awaiting review)

- `/stocks/[symbol]` opens on the stage (`data-page=stock`) with:
  - a dateline: name, latest stored session, Daily / EOD and currency, plus an outlined "Add to watchlist" that opens a paper panel
  - the symbol at display scale, with the close as a large reading beside the 1D change, its session and the help disclosures
  - the engine's status line (`◆` plus rule labels, or an explicit not-flagged / incomplete / unavailable state) linking to the evidence
  - a **volume study** (`stock-volume-study.tsx`): the stock's own 20 prior stored sessions plus the latest session. The dashed baseline is derived from the engine's relative volume (observed ÷ ratio), so no formula is duplicated. Missing volumes are drawn as gaps, and with no ratio there is no baseline. It is covered by a test.
- The paper sheet has:
  - provenance
  - the chart as the main evidence plate, with text range tabs and a ruled readout
  - the three baseline rails in one row
  - the ruled quantitative readings
  - a sticky margin column: guided analysis with a left rule, and rule evidence with ruled items (triggered items take a left rule)
  - the historical context, references and diagnostics
- Section order is unchanged: quote → chart → metrics → evidence → diagnostics.
- Fallback states under `/market` and `/stocks/*` (not found, unavailable, loading, error) automatically get a paper sheet.
- Native `<meter>` elements are monochrome site-wide (the percentile meter was rendering browser green).
- Removed the legacy security header, workspace, guided-analysis, metric-grid, chart and baseline CSS.
- Validation: UNP at 1440 × 900 and 390 × 844 with no overflow. The watchlist panel opens on paper, not-found renders on paper, and there are no console errors. Lint, typecheck, 278 tests and build pass.

## Phase 4 — Screener (done, awaiting review)

- `/screener` opens on the stage (`data-page=screener`) with:
  - a dateline
  - a display `Screener` headline and its description
  - the match count as a large reading ("N of 50 match every active condition")
  - the **applied conditions as a typographic statement** in large type, joined by "and"
  - the **census**: one mark per screened security, ordered match → no match → unavailable → failed. Matches are full-height paper, non-matches are short gray, and unavailable or failed securities are dashed gaps, so missing data never reads as passing or failing. Counts sit underneath. `census.tsx` has its own test.
- The paper sheet has:
  - freshness
  - a **condition bank**: large-type category tabs with a heavy rule on the active tab, then ruled rows of label / comparison / threshold with bottom-ruled fields and large threshold figures. Apply is the ink block and Reset is a text link.
  - the matches heading and counts, then the results table. An active filter column is marked by a heavy bottom rule instead of a tint, and sort links underline on hover.
  - the empty and coverage states, references and the data notice
- The form is the same GET form, so URL state, sorting, validation and the keyboard tab pattern are unchanged.
- `responsive-presentation.test.mjs`: the comparison/threshold pairing is now asserted through the `condition-inputs` class instead of a Tailwind grid class. The 44 px touch-target check stays (`min-h-11` kept on the controls and reset).
- Removed the legacy screener workspace, filter-bank and applied-filter CSS.
- Validation:
  - Desktop and 390 px have no overflow.
  - Submitting the 1D return ≥ 1 filter produced 4 matches, and the conditions statement, count, census and table agree.
  - Invalid input shows the correction alert.
  - No console errors.
  - Lint, typecheck, 279 tests and build pass.

## Phase 5 — Watchlists, Account, Auth (done, awaiting review)

- Framing is now generic: `WorkspaceFrame` marks stage routes with `data-stage` (market, stock, screener, watchlist, auth). Composed page roots carry `.archive-page`. Any other child, such as loading, error or not-found, gets the paper sheet automatically.
- Shared stage parts: `.archive-dateline`, `.archive-reading` (display headline plus readings), `.stage-action` (label on a hairline with a rotating `+`), `.stage-link`, `.archive-input` and `.archive-button`. The watchlist `MutationForm` constants now use them, so creating, renaming, deleting, adding and removing all share one control language. That includes "Add to watchlist" on Stock Detail.
- `/watchlist` signed out: a full stage composition with the "Keep your research in view." display headline, a description, a stage action to sign in, a create-account link and a margin note.
- `/watchlist` signed in:
  - The stage holds the dateline, a display headline, and the four monitoring counts as readings.
  - A **roster**: one mark per saved security, flagged first. A bright left rule means flagged by the engine; a dashed rule means data needs attention. Each mark links to the stock.
  - List names appear in large type as anchors, with a create-watchlist disclosure that opens a paper form.
  - Each list is a paper document: large name, count, "Manage watchlist" disclosure, then the ruled table.
- `/sign-in`, `/sign-up` and `/account`: a display statement on the stage ("Return to your research." / "Keep your research together." / "Signed in. Research saved.") beside one paper sheet with bottom-ruled fields and an ink submit. The account details are ruled rows.
- Removed the legacy monitor-toolbar, watchlist-intro and auth-workspace CSS.
- Validation:
  - Signed-out `/watchlist`, `/sign-in` and `/sign-up` checked at 1440 px and 390 px, with no overflow or console errors.
  - Lint, typecheck, 279 tests and build pass.
  - Signed-in flows, with the user's approval, using a disposable local test account (`example.test` address) in the development database:
    - sign-up redirects to Account
    - create watchlist
    - add UNP, NVDA, ORCL and CSGP from each Stock Detail panel
    - rename the list and remove CSGP

    The stage readings, roster (flagged marks match the engine labels), list anchors, paper tables and management forms all updated correctly at 1440 px and 390 px. No overflow and no console errors. The test account and its list remain in the development database.

## Phase 6 — Learn and Glossary (done, awaiting review)

- `/learn` and `/learn/glossary` are stage pages (`data-page=learn`). Each opens with a dateline, a display headline ("Learn by comparing." / "Metric glossary.") and a lede.
- On Learn, the **baseline lab sits on the stage as an instrument**, matching the landing's history scene:
  - large-type tabs with a paper rule on the active one, and a large live output reading
  - a full-width range control
  - prior marks in gray, the observation in paper (SVG colours moved to classes, so they follow the context)
  - large σ readings and the relative-volume study
  - limits in a ruled margin note

  The engine calls and the 3.97σ / 0.99σ / 2.40× results are unchanged. The stale "blue is the current observation" caption now reads "the large solid mark".
- Lessons and glossary entries form a paper reading document:
  - a sticky margin index with a ruled heading
  - sections separated by hairlines, with large headings and a 17 px reading measure
  - examples as left-ruled notes, and glossary formulas in mono with a left rule
  - concept links as an annotation row
  - on mobile, the index becomes a horizontal scroller
- Removed the legacy reading-workspace, learn-intro and baseline-lab CSS (including its mobile overrides).
- Validation: Learn (both lab modes) and Glossary, including `#relativeVolume` deep links, at 1440 px and 390 px. No overflow and no console errors. Lint, typecheck, 279 tests and build pass.

## Phase 7 — Route states and cleanup (done, awaiting review)

- `src/components/archive-state.tsx` provides the shared states:
  - `ArchiveLoading`: the route's own dateline and display title over a quietly building field of graphite marks. It is a non-data illustration with `role=status`, and the animation stops under reduced motion.
  - `ArchiveStatement`: a display statement, the existing safe message, one recovery action (`RetryButton`, a stage action) and Back to Market. It never shows raw error detail.
- Every route's `loading.tsx` / `error.tsx` (root, market, screener, watchlist, account, stocks) and the stock `not-found` use them. Each loading state matches its page's opening, so the handoff into content is continuous. The stock "reference data not loaded" state uses `ArchiveStatement`.
- `BriefComparisons` (the full, non-compact Brief) is restyled from the old dark-blue panel to a top-ruled paper section with ink and silver rails.
- Removed the unused `signal-landing.tsx` and `page-placeholder.tsx`, plus the `.introduction-*`, `.product-path` and legacy loading-skeleton CSS. The landing test now covers `BaselineLab` directly and asserts that the lab has no hard-coded hex colours.
- Validation:
  - Not-found and Screener loading captured in the browser.
  - Every route (`/`, `/market`, `/stocks/NVDA`, `/screener`, `/watchlist`, `/learn`, `/learn/glossary`, `/account`, not-found, archive prototype) at 390 px: no horizontal overflow, a display heading, and none of the legacy blue, green, red or orange computed colours anywhere.
  - No console errors.
  - Lint, typecheck, 279 tests and build pass.
- Not exercised in the browser: a live error boundary (no safe way to force one). It is covered by `stock-boundaries.test.mjs` and `screener-integration.test.mjs`.

## Status

The site-wide rollout is complete. Every route uses the Session Archive stage-and-paper language from `docs/DESIGN_LANGUAGE.md`. Remaining ideas, not scheduled:
- The hero-to-document handoff on the landing.
- The research gallery's paper specimen panel.
- A frame-rate profile of the scroll choreography.
- Removing the `/design/cinematic` preview routes once the landing is accepted.

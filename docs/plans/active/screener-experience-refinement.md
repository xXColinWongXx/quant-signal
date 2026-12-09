# Screener experience refinement

Active implementation · 5 December 2026 · `refine/screener-experience`.

## Inspected and findings

Read repository instructions and product, architecture, metrics, roadmap and design guidance, plus Market exploration, historical-session and Stock Detail plans. Inspected filter parsing/serialization, canonical comparison and sorting, tabbed GET form, applied conditions, Census, results, bounded shared retrieval and regression tests. Rendered the baseline at desktop/mobile, including relative volume ≥ 2 yielding zero matches on the latest stored session. Screenshots: `screener-experience-review/before-*.jpg`.

Existing strengths: precise four-way operators, percentage-point inputs, AND semantics, explicit unavailable/failed results, URL sorting, keyboard tabs, sticky headers/security columns, active-column labels and Census. Gaps: removing one condition, understanding thresholds before submission, explaining restrictive conditions, research return context and historical Screener support.

## Decisions

- Retain the GET/apply workflow and existing evaluator. Add a compact normalized value adapter so the same evaluator powers a local draft preview; no second filtering implementation.
- One contextual empirical metric plot adapts to the edited condition. Precise inputs remain authoritative; a supplementary threshold slider uses displayed units. Clearly distinguish all tracked observations from all-condition draft matches and applied results.
- Keep Census as the population overview. Separate unavailable and failed counts; add independent per-condition coverage and optional per-security evidence rather than another population graphic.
- Add a few editable presets using existing definitions/configured thresholds. No strategy or prediction claims.
- Reuse existing catalog validation and bounded historical reads for date-specific screening. Missing exact-date observations cannot be substituted. Carry conditions, ordering and date through Stock Detail and chart research.
- Preserve Session Archive and existing semantic direction tokens. No provider calls, infrastructure, migrations, additional dependencies or primary routes. No Git publication actions.

Validation: all 320 tests, lint and typecheck passed. Browser checks covered draft/apply agreement, invalid thresholds, keyboard slider, presets, combined SMA/return conditions, independent counts, reset, sorting, historical dates, Stock Detail return and back/forward. Desktop/mobile screenshots are in the review directory; no browser errors or page-level horizontal overflow were observed. The default production build stalled during compilation and was stopped before the Watchlist phase; production verification remains outstanding. Draft evaluation uses compact numeric/SMA snapshots and makes no server requests. Missing/failed, constant/outlier and future-data invariance cases are covered by deterministic tests rather than the live dataset. Saved screens and monitoring remain deferred.

# Market daily workspace

Audit: competing dark pulse, unprioritized transition lists, persistent 40-row table,
and finite sidebar created repetition and dead space. Preserve all data semantics.

Design: brief with three categorical highlights (new, added reasons, cleared,
removed reasons; tie by absolute z-score change then symbol). Quiet fallback uses
existing separate metric rankings and never labels ranks as anomalies. Full
comparisons remain disclosed. Static sparklines and baseline-marked RVOL bars
retain textual values; no chart library or new computation. Supporting compact forest pulse,
horizontal leaders, full-width top-ten activity table with explicit view-all.

Freshness stays adjacent to dates; title remains Market Brief rather than claiming
that every healthy EOD session is today. Consistently stale rows avoid repeated
warnings; heterogeneous stale rows retain them. Calculations and query path unchanged.

## Verification

Rendered the live 50-stock / 39-flagged session at 1920, 1440, 768, 390 and
360px. Browser DOM measurements showed no document-width overflow. Moved
methodology below highlights after the first mobile review. Verified full brief
disclosure and the activity table expanding from 10 to 39 rows and back to 10.
Fresh/stale, quiet, partial-comparison and deterministic ordering cases are covered
by automated fixtures; the persisted dataset was not changed to manufacture states.

No query, history calculation, ingestion, chart-library or provider changes.
Static SVGs reuse loaded history; only the top ten activity rows mount initially.
Deep comparison markup remains server-rendered inside native details elements.

Final checks: lint and typecheck passed; all 259 tests passed (six added);
Webpack production build passed. Existing Node module-type warnings remain.
Verified MRK briefing-to-detail continuity for session date, daily return, relative
volume and Elevated Volume reason. No database/provider performance benchmark was
needed for the unchanged read path; no new queries or metric computations added.

## Visual composition pass

Retain the shipped hierarchy and priority selection. Replace equal briefing columns
with a lead and two supporting stories. Use a light editorial surface, compact dark
Pulse, sage ranking board and contained research table. Enlarge static price previews;
mark comparison/current sessions, encode signed return deviation with paired markers,
and draw relative volume against an explicit 1× reference. Rails are geometric
presentation only, with exact values and explicit scale limits, never probabilities.
Keep all analytics, data reads, sorting, freshness and expansion behavior unchanged.
Validate populated, quiet, missing, flat and extreme-value visuals in tests, plus
rendered laptop/desktop/tablet/mobile review before final validation.


### Composition verification

Reviewed the actual persisted session at 1280×900, 1440×900, 1920×1080,
768×1024, 390×844 and 360×800. Refined the initial oversized lead, narrow-screen
axis labels, odd-category ranking gaps and table date wrapping after rendered review.
Desktop shows a lead beside two supporting stories; tablet places the lead above
two supporting stories; mobile is sequential. Exact values remain text, with
outline/filled markers and accessible SVG labels. No animation or new client state.

Verified keyboard focus, table expansion to 39 rows, alphabetical sorting and
collapse to ten. Seven additional tests cover rails, missing/flat history, actual
comparison dates, zero volume, outlier bounds and editorial priority. Final lint,
typecheck, all 266 tests and Webpack production build passed. Existing Node
module-type warnings remain. Quiet/stale and partial states are covered by existing
fixtures; live data was not modified to manufacture those states.

No analytics, priorities, provider calls or database reads changed. New graphics are
server-rendered SVG; optional sparkline stretching leaves other surfaces unchanged.

## Identity audit — November 24

Reviewed live `/market` and sampled the attached 34-second reference video before
editing. The video supplies the same design-pattern checklist as the request;
it is reference material, not an additional source of task instructions.

| Pattern | Finding and decision |
| --- | --- |
| Tags/pills | Not prevalent; keep native select controls, avoid new badges. |
| Italics | Not present; no change. |
| Trendy serif | Not present; keep research-oriented sans serif. |
| Negative kerning | Present in ticker/title styles; return to normal spacing. |
| Over-detailed UI | Repeated miniature evidence panels; unify aligned comparisons. |
| Dividers | Present throughout non-tabular sections; remove ornamental rules. |
| Tonal variations | Several near-identical sage/beige fields; reduce to page, plot and table. |
| Bordered containers | Repeated section framing; retain table containment only. |
| Decorative diagrams | None; retain real baseline and observation graphics. |
| Redundant copy | Dates, EOD context and education repeat; consolidate. |
| Faux code paths | Hidden Market eyebrow still exists in markup; remove it. |
| Section numbering | Story/monitor numbers are decorative; remove. Leader ranks are real. |
| Eyebrows | Brief/Pulse labels repeat headings; integrate useful context. |
| Grain/dithering | Not present; do not add. |
| ASCII/terminal graphics | Not present; observation markers encode data, not terminal decoration. |
| Rounded icon boxes | Not present; do not add. |
| Excessive monospace | Limited to ranks/numerics; retain tabular numbers for comparison. |
| All-caps subtitles | Story categories use uppercase/tracking; use sentence case. |
| Gradients | Not present; do not add. |
| Periods in titles | Not present in Market headings; no change. |

Composition: one lead trajectory, concise secondary changes, and a single aligned
comparison field. Equal reference positions across selected stocks encode each
stock's own standardized return and relative-volume baseline. Reuse calculated
values; shared display domains change only geometry. Keep a real previous-close
reference in the price plot; remove arbitrary area fills and decorative grid lines.
Consolidate healthy EOD context and retain full stale/failure/never-attempted warnings.

### Identity pass verification

- Replaced repeated per-stock panels with one lead price trajectory, two supporting stories, and aligned historical comparison rails. Common display domains preserve exact values and never affect selection or qualification.
- Consolidated duplicate session copy, nested comparison methodology under all changes, and linked canonical Learn/reference content. Preserved stale/failed/missing freshness warnings.
- Removed decorative section numbers, redundant mini-labels, repeated preview charts, and analytical-area borders. Retained real rank positions, table separators, baseline references, and numeric alignment.
- Inspected the rendered initial viewport at 1280/1440/1920px and the full 1440px page. Checked 390px and 360px layouts, mobile comparison rails, and session-change disclosure. No page-level horizontal overflow observed; the research table keeps its intentional scroll region.
- Live review used November 20 stored data with 50 stale histories. No ingestion was performed. Quiet/missing-data behavior remains covered by deterministic fixtures rather than changing the live database.
- Validation: lint, typecheck, all 268 tests, and Webpack production build passed. Added shared display-domain and compact freshness/date coverage; updated presentation assertions for revised labels.
- Visuals remain server-rendered SVG/CSS using already-loaded data. No new requests, providers, packages, chart instances, or analytics calculations were introduced. No production performance benchmark was claimed.

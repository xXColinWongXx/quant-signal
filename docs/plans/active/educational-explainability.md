# Educational / explainability layer

User-requested scope exception to the V1 feature freeze. Improves Understand using existing analytics only. No new metrics, providers, recommendations, AI or persistence. Branch: `codex/educational-explainability`; do not commit/push.

## Pre-implementation audit

| Concept | Existing surfaces | Explanation gap / duplication |
| --- | --- | --- |
| Price, close, daily currency / percent change | Stock quote, chart inspector/data table, Market, Screener, Watchlist | Daily/EOD labeling exists; no basic share-price or currency-versus-percent explanation. |
| 1D / 5D / 20D return | Stock metrics; 1D/20D also Market, Screener, Watchlist, leaders | Hover-only stock descriptions; guide and calculation panel repeat window definitions. 20D also called momentum. |
| Volume / OHLCV | Chart inspection, raw source, landing volume demonstration | Shares vs people/dollars and trade-direction limitations not available beside chart table. |
| Relative volume | Stock activity, Market table/leaders, Screener, Watchlist, landing studies | RelVol/Relative volume/ratio wording differs; guide, metric descriptions and demos repeat definitions. |
| Realized volatility | Stock activity, Market table/leaders, Screener, Watchlist | 20D volatility / realized volatility / annualized differ; “Activity & risk” can imply more than variability. |
| Volatility percentile | Stock percentile scale and anomaly evidence | Historical rank explained in technical details; ties, overlapping windows and probability distinction not nearby. |
| SMA20 / SMA50 | Stock metrics; Screener comparisons | Mean-of-closes hover labels and shared guide; no current-value interpretation or equality explanation. |
| Return / volume z-score | Anomaly evidence, Market, Screener; return score also discovery ordering | Standard deviations and signed vs absolute comparison require prior knowledge. Guide/rule details duplicate baseline explanations. |
| Anomaly / reasons | Market highlights/table, Stock evidence/detail, Watchlist badges | Engine evidence is strong; meaning and limitations need a canonical beginner explanation. Partial checks already tracked. |
| Rankings | Market leaders and sorting across tables | Existing rank-vs-flag caveat is correct, but no teachable comparison example. |
| Tracked universe / breadth | Market session strip and coverage | Correct same-session exclusions, but equal-weight counts and selection bias need explanation. |

## Architecture and staged implementation

1. Central typed `src/lib/education/concepts.ts`: reusable definitions, plain language, interpretation, purpose, caveat, formulas and justified ranges.
2. Pure interpretation functions consume metric/anomaly snapshots. Rules retain engine thresholds and baseline text; comparisons require aligned dates. No duplicated flag classification.
3. Native in-flow disclosures at metrics and column headers; separate controls from sorting. Collapsed page guides and stock evidence summary. Avoid hover-only access, clipping and modal state.
4. Eight short Learn topics at `/learn`, glossary at `/learn/glossary`; navigation entry and deep links. Existing metric guide consumes canonical definitions.
5. Behavioral/content-render tests; lint, typecheck, full tests and production build.

No global Explain mode: local disclosures preserve a compact default and avoid per-user state or duplicate layouts. Learn covers relationships; glossary carries reference detail. Landing-specific synthetic demonstrations can retain their step-by-step teaching narrative while using canonical definitions for general interpretation.

## Verification

Completed with Node 24.20.0:

- `pnpm lint`: passed.
- `pnpm typecheck`: passed.
- `pnpm test`: 192 passed, including six new education tests covering units/signs/zero, unavailable data, threshold precision/configuration, incomplete coverage, session alignment, SMA equality, lesson references and rendered disclosure/glossary links.
- `pnpm build`: default Turbopack blocked first by restricted font fetching, then by a helper-process port-binding restriction.
- `pnpm build --webpack`: production build passed with network access for existing Google Fonts; both Learn routes prerendered.
- `git diff --check`: passed.
- Chrome preview: Learn rendered, Enter expanded relative-volume help with visible keyboard focus; Stock Detail `/stocks/KO` rendered actual-value summary, matching anomaly evidence and existing freshness warning.

Physical touch-device and screen-reader testing remain unverified. Disclosures use native summary/details controls, in-flow content and no hover dependency. No global explanation preference or new analytics were added.

Review routes: `/learn`, `/learn/glossary`, `/stocks/KO`, `/market`, `/screener`, `/watchlist` (authenticated), and `/` for shared landing-demo copy.

Proposed commit boundaries (not committed):
1. `feat(education): add canonical metric knowledge and deterministic interpretations` — library, behavioral tests and audit.
2. `feat(education): integrate contextual help and stock reading guides` — analytical surfaces, shared guide, landing reuse and presentation-test updates.
3. `feat(learn): add concise lessons and linked metric glossary` — Learn routes and navigation.


## Final beginner review — 2026-11-17

Review performed on `feature/education-layer`. The checkout initially used
`codex/educational-explainability`; the requested branch was fast-forwarded to its
existing education commits before edits. No new commits or pushes were made.

- Market: reviewed coverage, same-session breadth, ranking versus anomaly copy,
  column disclosures and the reading guide. Existing distinctions match the code.
- Stock Detail: moved daily-change help beside the quote, named the stock in the
  immediate interpretation, supplied aligned quote values to SMA disclosures, and
  kept rule thresholds/baselines inside secondary methodology disclosures.
- Screener: added a collapsed guide explaining percentage inputs, ratios, signed
  z-score comparisons and matching versus flagging; added help beside SMA filters.
- Watchlists: added a collapsed guide to signed-out and signed-in surfaces,
  explaining monitoring, dates and flags. No account or watchlist data was changed.
- Learn: split z-scores and anomalies into sequential lessons (nine topics total),
  with a numerical z-score example before classification.
- Glossary: continues to render the same canonical content as metric help; formulas
  now sit behind a separate “How it is calculated” disclosure on both surfaces.
- Precision: tiny nonzero returns say “less than 0.01%” instead of implying a zero
  move. Short rule interpretations use engine status, never rounded values or a
  separately calculated threshold.

Mathematical audit checked return endpoints, current-close inclusion in SMAs,
prior-only volume means, 20-return sample volatility and annualization, signed
z-scores, midpoint percentile ranks, configurable inclusive anomaly rules and
same-session ranking/breadth eligibility against their implementations. No new
metrics or changes to calculations were needed.

Validation: lint, typecheck, all 195 tests and `pnpm build --webpack` passed.
Three new tests cover tiny returns, brief rule semantics and methodology/SMA
rendering. Chrome checks covered all six routes, 390px layouts, Enter activation
and the Stock Detail → glossary anchor → Learn path. Native touch hardware and
screen readers were not tested. Watchlists was signed out in the browser; the
monitoring table was reviewed in source and covered by existing rendering tests.
An observed hydration warning identified extension-injected HTML/body attributes,
not education component markup; no unrelated browser changes were made.

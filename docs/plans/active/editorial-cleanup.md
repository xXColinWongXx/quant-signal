# Application editorial cleanup

Completed 8 December 2026. Editorial changes only; no Git publication actions.

## Workspace review

| Workspace | Removed, rewritten or consolidated | Deliberately preserved |
| --- | --- | --- |
| Landing | Removed Session archive / successive observations, Keep the distinction, narrative eyebrows, repeated captions and footer slogans. Replaced abstract section statements with relative-volume and baseline descriptions. Consolidated hero disclosure to Illustrative data · not live. | Exact main headline and markup; existing layout classes, artwork, background, animation hooks, charts, navigation and controls. Synthetic labels at examples, exclusion of observed session from baseline, volume interpretation limits, delayed-data notice. |
| Market | Shortened no-change notices, loading and error instructions; removed redundant direction to leaders below. | Session dates, tracked-universe scope, transition definitions, comparison coverage, independent rankings, missing-data distinctions and chart instructions. |
| Stock Detail | View anomaly checks and Metric interpretation replace narrative action labels. Removed repeated chart-range disclaimer from metrics panel. | Chart itself still explains inspection versus page analysis. Units, dates, thresholds, calculation details, metric definitions and accessible chart instructions remain. |
| Historical Context | Shortened forecast warning and cutoff explanation; tightened matched-event navigation instructions. | Cutoff exclusion, match criteria, per-horizon sample sizes, unavailable outcomes, methodology, overlap/selection limitations and historical-only interpretation. |
| Screener | Removed Same metrics as Market and Stock Detail; No active filters replaces narration. Shortened preset and threshold instructions; Condition coverage identifies the disclosure directly. | AND semantics, independent overlapping counts, draft/applied distinction, bounds, unavailable-data behavior and recommendation limitation. |
| Watchlists | Removed Your securities / What changed and Same evidence as Market. Simplified signed-out heading and instructions; consolidated duplicated data prose. | Sign-in actions, add-stock instructions, securities versus holdings distinction, dated session comparison, 20-session previews, independent scales, gaps and accessible values. |
| Learn / Glossary | Compare historical baselines replaces Same observation / Different context; Lower/Higher variability identifies comparisons. Removed decorative dateline copy and redundant glossary subtitle. Standardized Interpretation / Use / Limitations. | All concept definitions, formulas, lookbacks, synthetic teaching disclosure and interpretation limits. |
| Authentication / Account | Access your watchlists / Save your watchlists replaces decorative statements. Concise email/password instruction; removed duplicate account explanation. | Labels, validation, authentication states, public-access context, account actions and links. |
| Navigation / shared states | Research limitations identifies shared footer destination. Simplified loading and retry text. | Routes, accessible names, skip link, error meaning and persisted-watchlist reassurance. |

Updated DESIGN_LANGUAGE.md to require purposeful copy and prevent reintroducing the removed decorative annotation examples.

## Validation

- `pnpm lint`: passed.
- `pnpm typecheck`: passed.
- `pnpm test`: 339 passed, 0 failed. Four presentation assertions updated for intentional text changes; existing functional coverage retained. Landing test additionally protects the exact main headline and absence of representative removed phrases.
- `pnpm build`: default Turbopack stalled at production compilation and was stopped.
- `pnpm build --webpack`: passed, including static generation and production route output.
- `git diff --check`: passed.
- Browser review at desktop (1440px) and mobile (390px): landing, Market, stock detail, Screener, signed-out Watchlists, Learn, Glossary and sign-in. No horizontal page overflow observed. Landing slider updated its ratio correctly and gallery tabs changed content. Historical Context with real matching events was inspected at desktop and mobile widths; sample sizes, cutoff and no-forecast disclosure remained readable.
- No CSS, artwork, animation hook, data calculation or route behavior changes.

## Limits

- Signed-in Watchlist and Account states were reviewed through source and automated coverage, not a newly authenticated browser session. No credentials or account data were changed.
- Loading/error and validation states were checked in source and tests; not every possible failure was forced in the browser.
- Original `/design/cinematic` comparison prototypes remain historical design references, with their original copy. They are explicitly labeled prototypes and are not the production landing or product workspaces.
- This is a copy/layout review, not a full accessibility audit.

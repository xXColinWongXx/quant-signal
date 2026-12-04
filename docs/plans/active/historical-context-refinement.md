# Historical Context refinement

Active implementation · 3 December 2026. No Git publication actions.

## Findings

The existing deterministic engine chooses the first triggered anomaly rule, matches the sign of 20-session return, and additionally matches return-z-score sign for Large Price Move. It reconstructs prior states once and calculates 1/5/20 stored-session outcomes only after qualification. All observations and outcomes end at the page cutoff. Current sessions never match themselves. The UI has criteria, summary statistics and an oldest-first static evidence table, but no condition selection, distribution or event navigation.

Inspected AGENTS/CLAUDE, product vision, architecture, metrics, roadmap, design language, original explorer, historical Market and Stock Detail plans, domain engine and regression tests. Rendered NVDA's 2026-11-30 historical view at desktop and mobile; baseline screenshots in `historical-context-review/`.

## Implementation decisions

- Preserve the first-triggered default. Offer only actually triggered rules; reconstruct states once for all choices. Send compact event evidence, not complete metric/anomaly snapshots, to the interactive component.
- Keep condition/horizon/sort in validated URL state with local interactions. No provider requests, new routes or repeated engine runs for those interactions.
- Retain all three summary columns. Add one compact empirical distribution for the selected horizon with signed data marks, zero reference, exact sample counts and accessible event evidence. No fitted curve or probability claim.
- Let users inspect/sort individual events and open their existing point-in-time Stock Detail, carrying an explicit return link to the original research date and controls, plus original Market context.
- Preserve formulas, thresholds, missing outcomes and temporal boundaries. Explain overlapping samples, retrospective condition choice and adjusted-price limits.
- User's brief supersedes the previous design restriction on historical outcome colours: observed signed returns may use restrained existing red/green tokens. Update that rule.

Validation and measured performance will be added after implementation.

## Delivered

The first-triggered report is unchanged. The engine can now prepare every actually triggered condition through one reconstruction and a shared per-event forward-outcome cache. The client receives compact, deduplicated evidence and condition membership. Condition selection, horizon selection and outcome/date ordering run locally and update validated URL parameters. A shared URL requesting a non-triggered condition explicitly explains its fallback to the original default; no criterion is weakened.

All three horizon summaries remain visible, with median emphasis, available/matched counts, unavailable counts, average, best, worst and positive/available counts. Clicking a horizon selects one empirical ordered-return plot: every finite outcome appears at its exact signed horizontal return, vertical position is ordinal rank, the solid reference is zero, and full extents retain outliers. There is no binning, fitted curve or probability claim. Empty horizons show an explicit statement; small samples carry caution. The numerical event table is the accessible alternative.

The event table renders 20 rows at a time, supports chronological and selected-horizon return sorting, and keeps unavailable outcomes last. Selecting a date focuses its evidence, including event return, momentum sign/value, return and volume z-scores, relative volume, volatility percentile, triggered reasons and the selected outcome's unavailable reason. Historical Stock Detail links reuse exact-date validation. Dates outside the selectable session catalogue retain inline evidence with an explanation instead of a dead navigation offer.

An explicit same-security return token preserves original research cutoff, condition, horizon and ordering. Original Market filters/date travel separately and remain intact. Chart-driven subsequent historical navigation also carries the research return token. No arbitrary return URL is accepted. Unavailable event-page states retain a research return link.

## Quantitative safeguards and design

- No metric formulas, thresholds, lookbacks, current-event exclusion, candidate qualification or outcome arithmetic changed.
- Each state has its own prior baseline. Later observations are removed before reconstruction and outcome calculation. Outcome availability never affects qualification.
- Missing outcomes remain null; zero is available but not positive. Selected-rule and momentum failures count as excluded candidates; evaluated nonmatches are counted separately.
- Detail disclosure covers shared-condition matching, overlapping/non-independent events, small samples, retrospective selection bias, current configuration, split-adjusted price history, provider revisions, missing stored sessions and no dividend reinvestment.
- Session Archive typography, hairlines and monochrome controls remain. The brief's explicit request permits existing muted semantic return colours on historical text/marks; DESIGN_LANGUAGE now records this exception. No additional price chart, new primary route, dependency or migration was added.

## Performance

A local synthetic 1,300-observation profile, five alternating runs, measured median 328ms for the original default report and 330ms for all four conditions (ranges 322–404ms and 323–346ms respectively). This is a local computation comparison, not a production latency guarantee. Shared reconstruction dominates; additional matching scans reuse states and outcomes.

For that fixture, all four complete reports serialized to 511,838 bytes; the compact model was 96,894 bytes for 216 unique events (about 81% less). Browser interactions do not fetch or recompute the history. The existing session catalogue is reused in historical views; latest pages with matches load it once for link availability. No provider request or persistent cache was introduced.

## Browser validation

Before/after screenshots are in `historical-context-review/`. Inspected actual application output at 1440px desktop and 390px mobile:

- NVDA 2026-11-30: one triggered condition, 120 matches, different horizon coverage (120/116/105 available), default comparison preserved.
- NVDA 2026-11-23: four triggered conditions; default Large Price Move gives 7 matches and selecting High Relative Volume gives 13. Exercised 1/5/20 horizons, condition selection, outcome sorting, event evidence and reload/return state.
- Opened a 2022-09-01 event from the 2026-11-23 research cutoff. Returned to High Relative Volume, 20 sessions and lowest-first ordering. Original declining/symbol-sorted Market context and 2026-11-27 return date were preserved.
- KO latest stored 2026-12-02: no triggered condition, no match search or invented comparison.
- Temporary, explicitly synthetic browser fixtures exercised one/two-event samples, no matching events, insufficient history, and wholly unavailable 5/20-session outcomes. The QA-only route was removed; synthetic screenshots remain labelled. A mobile unavailable-label overlap was corrected and rechecked. No page-level horizontal overflow was observed; the detailed event table scrolls within its own region.
- Browser review caught and fixed an SVG-title hydration mismatch by rendering a single title string. Subsequent reloads and navigation produced no new errors; a regression test protects title markup. Physical-device touch gestures and assistive-technology speech output were not independently tested.

## Validation and remaining scope

Lint and typecheck pass. Full test suite and production build results are recorded below when final checks finish. Existing quantitative and functional tests were retained; added coverage checks all-condition/default equivalence, temporal isolation, compact evidence, ordering/null handling, exact plot extents, navigation validation, shared-link fallbacks and markup hydration boundaries.

The default Turbopack production build cannot bind its worker port in this environment (Operation not permitted). The Webpack production build passes. No build configuration was changed. The existing Node module-type warning remains unrelated.

Deferred: arbitrary research expressions, unconditional baselines, cross-security comparison, saved configurations, retrospective outcomes beyond the page cutoff, backtesting, forecasts and statistical confidence claims. Browser history retains the comparison controls, not the event-table page or expanded disclosure state. Event dates outside catalogue coverage are inspectable inline only. No provider sync, migrations, commits, pushes, merges or PRs were performed.

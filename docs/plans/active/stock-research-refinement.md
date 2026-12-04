# Stock research refinement

Branch: `refine/stock-research`. Implementation completed, 3 December 2026. Preserve Session Archive and the existing data/analytics architecture. No commit, push or PR.

## Inspected

Read project instructions, product/architecture/metrics/roadmap/design documentation and relevant guided-analysis, historical-session, Market-refinement, semantic-colour and historical-context plans. Inspected Stock Detail, PriceChart, chart utilities, volume study, evidence, Guided Analysis, Historical Context and watchlist control. Rendered NVDA latest session at desktop/mobile and exercised keyboard and candle controls. Baselines: `stock-research-review/before-*.jpg`.

## Findings and implementation

- Chart keyboard crosshair callbacks can overwrite an exact selection with an adjacent session; visual price and readout can disagree. Selection needs explicit ownership and pinning.
- Chart instance is destroyed on range/style changes. Retain the instance and update data/visibility, with explicit fit/reset.
- Price and volume share an axis already; enrich the shared readout with exact volume, prior-volume baseline and relative volume from existing functions. Opening volume study remains an analysis-session summary, not another chart explorer.
- SMA20/50 exist in metrics but are absent from chart context. Add optional monochrome overlays using the existing SMA utility and complete prior history.
- Inverting volume / relative-volume cannot recover the baseline when current volume is zero. Use the existing historical volume baseline instead.
- Preserve page-level analysis date independently from chart inspection; offer explicit analysis of a selected stored date while carrying Market return context.
- Retain deterministic Guided Analysis and historical matching. Clarify section navigation and rule thresholds; avoid duplicate graphics.

## Safeguards and validation

No thresholds, metric formulas, provider, universe, storage, auth or historical matching changes. Chart interaction reads supplied stored history only. No fabricated candles, values or missing sessions. Validation results and limitations follow.


## Delivered

Retained Lightweight Charts and a single mounted chart instance. Added exact-date pinning via click, keyboard, date selector and data-table dates; range changes preserve a pin when still visible. Reset zoom restores the fitted view. Fixed the adjacent-session keyboard/readout disagreement by separating pinned selection from crosshair callbacks. Optional dashed SMA20 and dotted SMA50 use the shared analytics utility and full warmup history. Invalid prices/candles and volumes remain gaps; zero volume remains valid.

The selected observation shows OHLC, exact shares, daily return, prior 20-session mean volume and relative volume. Page analysis stays fixed until the explicit historical-analysis link is followed. That link preserves the original Market date/filter return context. Section navigation and configured rule thresholds clarify the existing evidence; Guided Analysis and historical matching remain unchanged. Historical watchlist copy explains latest-data monitoring, and Escape restores trigger focus.

## Validation results

- Lint, typecheck and all 313 tests passed. Added coverage for invalid candles/volumes, full-history SMA equivalence, future-data independence, zero/missing volume baselines, controls and original Market context preservation.
- Production Webpack build passed, including static generation and route compilation. Default Turbopack build could not bind its worker port in this environment (Operation not permitted); no build configuration changed to conceal it.
- Browser before/after inspection: NVDA flagged positive-return session, a negative historical NVDA session, and KO unflagged decline. Verified line/candles, both overlays, exact-date keyboard/select controls, range pin retention, reset zoom, historical cutoffs and Market return context. Signed-out watchlist message and Escape/focus restoration verified.
- Desktop 1440px and mobile 390px inspected; mobile document width did not exceed viewport. Final browser error log was empty. Screenshots are in `stock-research-review/`. The comparable final captures use NVDA through 2026-11-30, 3M, pinned 2026-11-27; this date became historical when newer stored sessions arrived during review.
- SMA preparation for two overlays across 1,300 synthetic observations improved from roughly 2,310ms to 80ms by validating history once and passing exact windows to the unchanged shared utility. Exceptional histories retain validation semantics. This is a local measurement, not a production latency guarantee.

## Limits

Physical-device pinch gestures and authenticated watchlist writes were not exercised in browser; keyboard, desktop interaction and mobile layout/date selection were checked, with existing automated auth/ownership coverage retained. Missing/invalid and short-history behavior is covered with deterministic fixtures rather than modifying stored provider data. Dates too early for supported page analysis retain existing unavailable-session handling. No provider sync, migrations, commits, pushes or PR creation were performed by the agent.

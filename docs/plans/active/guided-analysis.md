# Guided Analysis

Replace the existing Reading this session disclosure with a concise synthesis and
six expandable evidence sections. No new metrics, thresholds, queries or dependencies.

1. Pure structured interpretation in the education layer; reuse canonical wording,
   formatting and glossary IDs. Engine statuses alone establish unusualness.
2. Update existing StockExplanation and pass freshness from Stock Detail.
3. Semantic tests for direction, custom thresholds, volume/volatility, SMA states,
   incomplete and mismatched sessions; rendering tests for disclosure and links.
4. Run lint, typecheck, full tests, production build and rendered review.

Safeguards: return sign and z-score sign are independent. Non-triggering rules do
not prove typicality. Missing values are unknown, never normal. Quote, metric and
anomaly sessions must match before combining evidence. Chart range does not change
analysis. Staleness is inherited from the existing data layer.

## Completed validation

- Pure helper and replacement StockExplanation integrated without new queries,
  provider calls, schema changes, dependencies, formulas or thresholds.
- 18 added semantic/rendering tests; all 231 repository tests pass.
- Lint and typecheck pass; Webpack production build passes.
- Browser review: AMD (price and volatility flags, below both SMAs) and WMT
  (non-flagged, decline while above both SMAs). Disclosure opens correctly and
  stale November 6 session wording remains explicit. Missing/partial cases use
  deterministic fixtures rather than changing the database.
- Existing Node module-type warning remains outside this feature's scope.
- No commit, push or ingestion performed. Local preview uses 127.0.0.1:3100.

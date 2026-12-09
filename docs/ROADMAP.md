# QuantSignal Roadmap

V1 product development is feature-frozen. This document separates implemented product scope from remaining release operations and future ideas. Release gates do not imply additional product features are required for V1.

## Implemented V1

- End-of-day market-data adapter, normalized OHLCV persistence, incremental refresh, and reconciliation.
- Shared deterministic return, moving-average, volume, volatility, z-score, and historical-context metrics.
- Explainable anomaly rules with evidence and explicit insufficient/unavailable states.
- Market discovery, Stock Detail with chart inspection, URL-based Screener, and authenticated owner-scoped Watchlists.
- Batched discovery reads, safe provider-failure handling, freshness reporting, auth/session boundaries, and regression tests.

See [Architecture](ARCHITECTURE.md), [Metrics](METRICS.md), and [Market Operations](MARKET_OPERATIONS.md) for implementation detail and assumptions.

## Release and deployment work

These are operational/release steps, not new product scope:

- [ ] Select a hosting platform and configure a production PostgreSQL database.
- [ ] Configure HTTPS `BETTER_AUTH_URL`, a unique production `BETTER_AUTH_SECRET`, and `DATABASE_URL`; apply and verify migrations.
- [ ] Decide between a permitted static demo dataset and live provider-backed operation. No demo seed is included today.
- [ ] For live provider mode, confirm external display, derived-data, storage/retention, attribution, and exchange rights in writing; configure `TWELVE_DATA_API_KEY` as a server secret.
- [ ] If using live provider mode, configure and observe a scheduled EOD `market:sync`, including failure notification and retained job logs.
- [ ] Run the [deployment checklist](DEPLOYMENT.md) and [manual smoke checklist](SMOKE_TEST.md) on the selected production mode.
- [ ] Add real screenshots and, optionally, a short demo clip after capture and review.
- [ ] Choose a repository license after reviewing third-party code, assets, and data terms.

Current provider permission uncertainty and scheduler details are recorded in [Market Operations](MARKET_OPERATIONS.md). Do not publish provider-derived market observations until their permitted use is clear.

## Future work (not implemented)

Potential later product directions, intentionally outside V1:

- Arbitrary/custom historical matching controls beyond selection among actually triggered conditions.
- Saved screeners and end-of-day alerts.
- Larger supported stock universe.
- A seeded public demo using data explicitly permitted for redistribution.

No new metrics, anomaly rules, chart indicators, screening workflows, AI, portfolio management, news, crypto, options, or backtesting are part of the current release scope.


### Daily Market Brief — implemented

- Market now compares the latest two represented completed sessions: new,
  persistent, cleared, and normal anomalies, with explicit unknown coverage.
- Added/removed reasons and paired relative volume, return z-score, volatility
  percentile, and 20-session momentum changes reuse the shared analytics engine.
- Existing current-state discovery, leaders and screener semantics are preserved.
- Personalized watchlist changes and SMA transition summaries remain deferred.


### Guided Analysis — implemented

Stock Detail includes a deterministic summary and optional walkthrough connecting
price movement, unusualness, volume, 5/20-session returns, moving averages,
volatility and exact engine reasons. Canonical glossary links explain the evidence.
No indicators, anomaly rules, prediction, AI, queries or schema changes were added.


### Historical Signal Explorer — implemented

Stock Detail provides explicit shared-condition matches, 1/5/20-session descriptive
forward outcomes, per-horizon coverage and individual historical evidence. Guided
Analysis links to the section. No predictive score, backtest or chart redesign.

### Historical Market sessions — implemented, awaiting review

- Market session navigation (previous, next, pick, return to latest) with shareable `?date=` URLs and server-side validation.
- Every Market section and the linked Stock Detail are computed from observations through the selected stored session; plan in `docs/plans/active/market-session-history.md`.
- Historical Screener now reuses this retrieval path; a retrospective "after this session" view remains deferred.

### Market daily workspace — implemented

- Brief-first hierarchy with deterministic session-change highlights and static evidence visuals.
- Secondary Market Pulse, responsive session-leader grid and full-width expandable activity table.
- Existing formulas, qualification rules, ingestion and persisted-data reads preserved.
- Comprehensive comparisons, calculation coverage and education remain available through disclosure.

### Historical Context refinement — implemented, awaiting review

Existing triggered conditions can be explored with unchanged defaults and matching rules. The section combines all-horizon summaries, one empirical outcome distribution, explicit coverage, sortable event evidence and point-in-time Stock Detail links with a research return path. No custom research engine, backtest, baseline comparison or predictive model was added. Details: `docs/plans/active/historical-context-refinement.md`.

### Screener experience — implemented, awaiting review

Editable research presets, individual condition removal, a shared empirical threshold plot and local draft counts reuse the canonical evaluator. Independent condition coverage explains exclusions. Session-specific screens and Stock Detail return URLs preserve filters, ordering and dates. Saved screens and monitoring remain deferred. See `plans/active/screener-experience-refinement.md`.

### Watchlist experience — implemented, awaiting review

Personalized dated session transitions, interactive categories, one selected-list table, URL sorting and Stock Detail return continuity. Reuses Market Brief definitions, bounded unique-symbol retrieval and existing owner-scoped mutations. Recent-close previews provide dated evidence without a historical anomaly scan. Saving refreshes membership feedback, disables duplicate saves and preserves a safe sign-in return. Copy/move operations, historical membership, alerts and portfolio features remain deferred. See `plans/active/watchlist-experience-refinement.md`.

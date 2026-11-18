# Daily Market Brief

Approved scope: compare the latest two represented completed daily sessions within
QuantSignal's tracked universe. No provider calls, new metrics, schema, alerts or AI.

## Design
- Market opts into an 82-observation batched tail (81 current + one prior); other consumers remain unchanged.
- Reuse current activity rows. Derive the prior snapshot from observations <= the prior session only.
- Select the latest represented session using existing breadth semantics; the prior session is the newest stored date below it. Missing either exact date excludes that symbol from comparisons.
- Classify transitions only with complete rule coverage in both sessions. Independently available metric pairs can still be compared. Preserve current rows and freshness warnings.
- Rank actual changes in relative volume, signed return z-score, volatility percentile and 20-session return by absolute difference, with symbol tie-breaks; show paired values, not scores. No new materiality thresholds. Zero differences are omitted.
- Dense brief above existing discovery/rankings; suppress duplicate leading cards, retain the full anomaly table. Reuse canonical metric education disclosures.
- Watchlist personalization deferred: public Market currently has no user/session dependency.

## Integrity and limits
Stored adjusted data is not a vintage archive. Filtering future observations prevents
look-ahead within calculations, but cannot reverse later provider corrections.
Session dates are inferred from stored observations, not an exchange calendar;
a universe-wide missing session cannot be detected. Stale data remains visibly dated.

## Stages
1. Pure comparison/classification and edge-case tests.
2. Opt-in batched composition, current-state equivalence and query-count tests.
3. Compact UI and education, quiet/partial states.
4. 50/100-symbol profiling, rendered checks, lint/typecheck/full tests/build.


## Verification results

Read-only local profiling: 50 symbols, 3 queries in both paths; 4,050 observations
before versus 4,100 with the brief. Three runs gave baseline totals of
587.7 / 319.9 / 322.8 ms and brief totals of 450.6 / 329.9 / 323.3 ms.
Database latency varies; isolated computation rose from ~94 ms to ~179–209 ms.
Synthetic 100-symbol prior-comparison computation measured ~174–177 ms; this is
not a measured 100-symbol database or HTTP benchmark. No provider calls or writes.
Actual stored comparison dates: 2026-11-05 → 2026-11-06, visibly stale.

Coverage includes all transitions, added/removed reasons, weekend/gap sessions,
missing exact dates, mixed sessions, incomplete history/volume, zero values,
deterministic ordering, quiet/stale states, look-ahead isolation, current ranking
and screener equivalence, and 82-row/full-history equivalence with three queries.


Final validation: lint clean, typecheck passed, 213 tests passed, Webpack production
build passed. Rendered review on the existing localhost:3000 server confirmed the
brief and stale warning; 390px layout wrapped without document horizontal overflow.
Observed counts: 1 new, 40 persistent, 3 cleared, 6 normal. Quiet/partial states
were exercised with deterministic rendering tests rather than altering stored data.
No database migration, external setup, ingestion, commit or push was performed.

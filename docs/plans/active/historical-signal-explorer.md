# Historical Signal Explorer

Scope: same-stock historical context using persisted history and existing analytics.
Branch was fast-forwarded to local main to include already-merged Guided Analysis.
No new commit was created by that fast-forward.

## Audit and design

50 stocks have 1,268–1,275 daily observations, ending 2026-11-06. Full single-stock
history already loads for the chart. Prior snapshots are reconstructed, not stored.
Selected first triggered rule + matching 20-session return sign; Large Price Move
also requires matching z-score sign. Other reasons can differ. No silent widening.
Rules and caveats are documented in METRICS.md. Forward outcomes never qualify an
event. Adjacent events remain included and explicitly non-independent.

## Increments

1. Rolling reconstruction and matching domain layer.
2. Forward outcomes and descriptive summaries (same domain module).
3. Historical Context presentation and Stock Detail integration.
4. Guided Analysis anchor and canonical education.
5. Semantic/rendering tests and read-only profiling.
6. Architecture, methodology and roadmap documentation.

## Performance / review

Three existing storage reads; no added queries, writes, provider calls or ingestion.
Read-only local profile: AMD 1,275 rows, 9 matches, 333–357 ms computation;
KO 1,268 rows, 212 matches, 332–333 ms; WMT 1,269 rows, no current anomaly,
2.8–2.9 ms after early exit (previously ~320 ms). These are local computation
measurements, not production load benchmarks. Supplied current snapshots are reused.

Browser reviewed AMD's summary and Guided Analysis anchor, KO's varying available
counts (212/208/205), and WMT's non-anomalous state. Missing, zero-match and few-match
states use fixtures. History remains stale and dated; no refresh was attempted.

No new chart or dependency: the outcome range and chronological table provide
inspectable dispersion without decorative visualizations. Future event highlighting
is deferred. Existing module-type Node warning remains unrelated to this work.

Final checks: lint clean; typecheck passed; all 244 tests passed (13 new explorer
cases); Webpack production build passed; git diff --check clean. Tests protect
rolling/full-engine equivalence, custom configuration, missing data, signed rule
boundaries, all forward horizons, summary arithmetic, temporal isolation, current
event exclusion, ordering, zero/few/many matches, education and conservative copy.
No commits or pushes performed.

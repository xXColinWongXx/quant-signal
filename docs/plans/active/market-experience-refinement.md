# Market experience refinement

Working branch: `refine/market-experience`. Scope: mature existing Market research; preserve Session Archive identity, quantitative definitions and storage architecture. No Git publication.

## Inspection and decisions

Read AGENTS, CLAUDE, product vision, architecture, metrics, roadmap, design language, historical-session, daily-brief, daily-workspace and semantic-colour plans. Inspected live latest session (27 November 2026), mobile and desktop, source composition, session selection, comparisons, rankings and Stock Detail links. Baseline screenshots are in `market-experience-review/`.

Underdeveloped: disconnected breadth/transition counts; flagged-only results cannot reveal cleared/normal or directional cohorts; chart marks inaccessible to keyboard; sort and expansion disappear on reload; GET date selection drops exploration; Brief compact mode hides paired evidence and can repeat the same deviation ranking three times. The map uses two valid historical metrics but its overlapping points and prominence poorly explain a session dominated by volatility flags.

Implementation plan:
- One validated URL exploration state and existing results table, reused by breadth, condition and transition controls. Explicit inclusion explanations, reset and unavailable states.
- Retain empirical return field and make individual marks inspectable with keyboard and pointer. Retain map as optional specialist comparison, not primary discovery.
- Preserve session/filter/sort context through navigation; maintain stored-session boundaries and exact-date validation.
- Refine Brief selection with transparent separate metric leaders and a transition example; show compact paired evidence without adding calculation queries.
- Preserve rankings as universe-wide comparisons and distinguish them from filtered results.
- Validate semantic edge cases, complete checks, real browser interactions and before/after layouts.

## Safeguards

No metric thresholds/windows, provider, schema, universe, ingestion, authentication or authorization changes. Missing comparison checks never count as cleared/normal. Cross-sectional rank is never an anomaly. Existing bounded history and point-in-time truncation remain authoritative. Historical Screener remains unsupported; only exactly representable latest-session conditions may link to it.

## Validation and remaining work

Implementation and validation in progress. No results claimed yet.

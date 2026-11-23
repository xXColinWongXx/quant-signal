# Market daily workspace

Audit: competing dark pulse, unprioritized transition lists, persistent 40-row table,
and finite sidebar created repetition and dead space. Preserve all data semantics.

Design: brief with three categorical highlights (new, added reasons, cleared,
removed reasons; tie by absolute z-score change then symbol). Quiet fallback uses
existing separate metric rankings and never labels ranks as anomalies. Full
comparisons remain disclosed. Static sparklines and baseline-marked RVOL bars
retain textual values; no chart library or new computation. Supporting light pulse,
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

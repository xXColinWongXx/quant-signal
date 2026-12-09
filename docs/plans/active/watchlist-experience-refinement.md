# Watchlist experience refinement

Implementation started 6 December 2026. No Git publication actions.

## Inspection and decisions

Inspected route, management forms/actions, owner-scoped repository, deduplicated batch retrieval, sortable table, shared Market Brief transitions, historical sessions, research URLs and existing authorization/metric tests. Reviewed project, architecture, metric, roadmap and Session Archive guidance. The rendered signed-out baseline is captured in `watchlist-experience-review/before-signed-out.jpg`.

Existing strengths: server-derived ownership for all mutations, atomic duplicate handling, batch loading of unique symbols, missing/stale disclosures, pending/error feedback, delete confirmation, keyboard table sorting. Gaps: no dated session comparison, static summary, repeated tables for overlapping lists, sort/context lost on research navigation, membership display not refreshed after saving.

Implement one selected-list monitoring surface with local URL-backed category/sort controls, using existing Market Brief transitions and exact common stored comparison dates. Retain precise metrics and the roster. Add only a compact 20-session close preview with gaps and dated inspection; do not recalculate historical anomalies for decoration. Preserve all existing management actions and ownership boundaries. Improve save membership feedback without redirecting research.

## Validation approach

The real application browser is signed out. Use an isolated temporary fixture surface for signed-in presentation/interaction; it must never bypass application authentication or modify real user data and must be removed before completion. Use the existing isolated PostgreSQL tests for actual authenticated mutations, ownership, duplicates and cascade behavior. Record performance, screenshots and final check results below.

## Implemented

- Dated combined/selected-list brief with new, persistent, cleared, no-condition and unavailable categories. Data attention is explicitly overlapping and includes stale refreshes. Roster retained with scope disclosure, rather than adding a second population visual.
- One table, deduplicated combined view, native URL category/list/sort controls, reset, empty and unavailable-list recovery. Existing raw-value sorting and unavailable-last behavior remain intact.
- Comparison evidence shows security status separately from reason additions/removals. Unavailable comparisons do not claim that no reasons changed.
- Twenty shared session closes per security, independent scales, gaps for missing/invalid closes, dated numeric inspection and historical Stock Detail links. No historical anomaly scans or new metrics.
- Stock/chart navigation retains validated list/filter/sort context. Current membership is explicitly distinguished from historical observations.
- Existing CRUD, duplicate and ownership behavior retained. Removal now confirms the named security/list. Save dialogs refresh membership after success and disable an already-saved selection while allowing another list. Safe sign-in/sign-up returns preserve research URLs.

## Quantitative and security safeguards

Shared `compareSessions` accepts an optional exact session pair; existing Market behavior is unchanged. Watchlists supplies the latest two eligible dates from the shared full-universe catalog. Both exact dates and complete assessments are required. Sparse, failed, stale and missing-volume states remain distinct. Catalog failure leaves comparisons unavailable. Snapshots, thresholds and formulas are unchanged. Historical close links describe observations, not historical membership or predictions.

No authentication bypass or repository mutation logic was added. Owner IDs still come from server sessions. Return URLs are reconstructed locally and post-auth destinations allow only internal research routes. No migrations, providers, dependencies or persistent research subsystem.

## Performance

Synthetic local profile, 50 unique securities supplied twice: 50 loads, approximately 207 ms to calculate rows/comparisons; 10,000 local category filters averaged 0.0005 ms each. Serialized rows were 145,981 bytes, including existing metric/rule evidence and 20 closes per security. This is a local synthetic measurement, not a production latency guarantee. Healthy retrieval remains one owner-list query, one session-catalog query and three batched price/reference/freshness queries. Price history is bounded to 82 observations per symbol; a regression test compares the result against full histories. Local selection/sorting makes no data/provider request.

## Browser verification

Real signed-out page and a temporary isolated synthetic surface using the production components. Checked all five transition states, missing-close gaps, combined and overlapping lists, empty list, activity selection, sorting, reset by keyboard, back/forward, dated close links, Stock Detail return parameters and signed-out save/sign-in recovery. Desktop 1440px and mobile 390px: no page-level horizontal overflow; table scroll is contained. Fixed expanded evidence wrapping and dark-stage select contrast discovered in review. No captured console errors. Screenshots in `watchlist-experience-review/` distinguish synthetic data. The temporary review route was removed before production build.

Actual authenticated browser CRUD was not exercised because the browser is signed out. Existing isolated PostgreSQL tests exercise real Better Auth sessions, create/rename/delete/add/remove, duplicates, cross-owner denial, revocation and cascade behavior; presentation tests do not replace those security tests. No real account or user list was modified.

## Validation and limitations

326 tests passed, lint and typecheck passed before the final CSS/history-state polish. Final verification and production build results follow. The default Turbopack build from the Screener phase stalled and was stopped; production validation uses the supported Webpack build without changing project configuration.

Deferred: copy/move between lists (existing add/remove remains sufficient), historical membership, historical anomaly strips (extra computation without sufficient monitoring benefit), direct duplicate save controls in every Market/Screener row, alerts, portfolio features and saved screens. Market/Screener continue through Stock Detail's shared save control. Stored sessions cannot reveal an exchange session missing from the entire provider dataset, and adjusted history is not a vintage archive.

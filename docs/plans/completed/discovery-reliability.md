# Discovery latency and stale-data investigation

Branch: `test/qa-hardening`. Scope: measured read-path/refresh defects only; no UI redesign, new analytics, cache service, or schema changes.

## Evidence before changes

- All 50 stocks are persisted (62,995 rows); every latest session is October 23. All last attempted/successful refreshes are October 25, no active leases or per-symbol errors. Expansion completed; no scheduled runner exists in the repository.
- Market and valid Screener requests each invoke one activity report. References, histories and refresh states are batched into three queries. Filter/sort navigations repeat this work; URL parsing is negligible. Page reads never instantiate the provider adapter.
- Three initial database/compute samples loaded all five years: data assembly 1.34–1.46s; history-query round trip/materialization 539–786ms; metric work 310–405ms; anomaly work 231–318ms; sparkline work 1–6ms. These are local wall times including remote database transport, not SQL-only execution times.

## Focused correction

Market/Screener require at most 81 observations: 60 prior rolling volatility values plus the current value and 20-return warmup. Other current metrics require no more than 50; monthly sparklines retain at most 32. Derive the depth from existing anomaly configuration and documented metric requirements. Use one indexed lateral tail query, retaining null rows, dates, per-symbol freshness and failure fallback. Stock detail, watchlist and ingestion reads remain full history. No cache is introduced.

Regression validation compares complete reports and Screener outputs against full histories, including insufficient history, missing close/volume, constant prices, empty histories, stale/error metadata and bulk-read failure fallback. PostgreSQL date/primary-key constraints guarantee valid unique stored dates; the metric engine itself remains unchanged.

## Operational checks

Run ordinary `pnpm market:sync`, without `--reconcile`. Verify actual returned dates separately from `checkedThrough`. Inspect provider date-boundary semantics if the requested final session is absent. Profile again on a stable post-sync dataset, then run all repository checks. Preserve scheduler as a documented production prerequisite.

## Verified results

- On the stable post-first-sync dataset, all three full/bounded paired runs produced identical complete activity reports and Screener results. Full histories: 63,295 rows; bounded histories: 4,050 rows. Both use three queries.
- Median data assembly: 1,360ms → 366ms. Median load wall time: 775ms → 258ms; report calculation: 585ms → 99ms. Separately timed breakdown: metrics 319ms → 20ms, anomalies 241ms → 67ms, sparklines 1.15ms → 0.21ms. URL parsing/filtering each stayed below 0.34ms. No duplicate report invocation or provider call was found on either page.
- `node scripts/profile-discovery.mjs` repeats the read-only comparison. Run against a stable dataset, without ingestion concurrently: changed observations/refresh timestamps between reads correctly fail its equality assertion. Initial exploratory runs during ingestion are not the equivalence evidence above.
- First ordinary sync: 50 updated, zero cached/busy/failed/unattempted, 395.9 seconds. Latest stored date advanced October 23 → November 2. Requested cutoff was November 3: date-only provider end bounds excluded the final session.
- Provider capability check with an explicit end-of-day timestamp returned November 4 daily bars. Adapter now sends `end_date=YYYY-MM-DD 23:59:59`, while normalization still rejects any observation outside the requested date range. This fixes the off-by-one boundary; conservative completed-session cutoff remains unchanged.
- Reference: https://support.twelvedata.com/en/articles/5214728-getting-historical-data . Its date-only end-date example excludes that date. Regression test verifies inclusion of the requested final session and rejection of later sessions.
- No effective scheduled refresh ran after October 25. Per-symbol attempt/success/error metadata and terminal incomplete-run summaries remain intact. The global sync row is a lease, not a durable run-history ledger; retain job logs in production. Scheduled EOD execution remains required.

### Final verification

- Corrected ordinary sync: 50 updated, zero cached/busy/failed/unattempted, 397.2s; 63,395 stored rows, every symbol ending November 4, matching the run's cutoff. No provider errors or forced reconciliation.
- Production HTTP medians (three samples): Market 1,583ms → 285ms; Screener 1,687ms → 335ms; filtered Screener 1,710ms → 271ms. First optimized Market request 1,008ms; warm requests 285/261ms. Local timing variability applies.
- Lint/typecheck, 183 tests and production Webpack build passed. Adapter tests assert explicit end-of-day bounds and reject future bars; the pre-existing request-basis test was updated accordingly.
- The user committed the implementation during the review; no commits or pushes were performed by the agent. Final operations/report additions remain a separate documentation increment.

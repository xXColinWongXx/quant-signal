# Curated universe expansion

## Approved scope

Expand the centralized bootstrap universe to 50 US common stocks across 11 sectors, retaining the original 12. Preserve provider validation, normalized OHLCV, formulas, anomaly rules, ownership behavior and public report interfaces. No schema changes or new services.

## Logical increments

1. `fix(data): report incomplete refresh runs accurately` — distinguish busy, failed and unattempted work from complete runs; separate request pacing from the network timeout; preserve owned lease renewal.
2. `perf(data): batch supported-universe reads` — batch reference metadata, full price histories and refresh states; reuse metadata; preserve per-symbol missing/error outcomes.
3. `feat(universe): expand to 50 curated US stocks` — sector-grouped configuration in `src/lib/stocks/universe.ts`; derive symbols centrally.
4. `test(universe): verify expanded market coverage` — real SQL batch equivalence, missing data, fallback behavior, configuration invariants, pacing and incomplete-run tests.
5. `docs: document expanded universe operations` — record live verification and remaining deployment gates.

## Validation so far

- Lint and typecheck passed.
- Full suite: 166 tests passed.
- Webpack production build passed (`pnpm exec next build --webpack`).
- No migrations or dependency changes.
- Baseline with 12 stored symbols / 15,132 rows: individual reads take 48 steady-state queries; batching takes 3. Three alternating rounds including analytics gave median 883 ms individual versus 473 ms batch. This measures data assembly, not browser rendering. The first individual round included four additional connection initialization queries.

## Provider gate and live run

The user confirmed 800 credits/day with more than 200 remaining and approved paced local/private validation and backfill. A capability probe confirmed 8 credits/minute and returned five-year AAPL daily OHLCV with volume using `adjust=splits`. The response is evidence of request/data availability, not proof of contractual display rights or independent verification of historical corporate actions.

The approved run validates every listing before writing any history, stops on an unresolved listing, reuses validated metadata and paces provider calls eight seconds apart under the existing renewable job lease. All 50 listings passed strict validation in 395.489 seconds. The first run stopped after 70 provider requests: 20 symbols updated, PG reported a storage error, and 29 symbols were unattempted. No symbol validation was relaxed. The database remained reachable and the job lease was released. PG succeeded on the normal-command retry; the original sanitized error does not establish its root cause. The resumed 30-symbol run completed in 453.2 seconds with no failures. All 50 now have persisted data: 62,975 rows, complete OHLCV, all seven initial metrics and all four anomaly rules available. See `docs/MARKET_OPERATIONS.md` for measured performance, mixed session dates and remaining incremental/manual checks. Do not treat configuration size as successfully ingested coverage.

Public deployment remains blocked on explicit external-display, derived-data, storage/retention, attribution, delay and exchange/redistribution permission checks. No production scheduler is enabled by this work.

## Incremental verification

An immediate repeat after successful ingestion can be cached for six hours. A cached run is not an incremental download, and `--reconcile` is not a normal incremental refresh. Verify and record those paths separately; do not alter stored timestamps or the clock to manufacture a live incremental result.

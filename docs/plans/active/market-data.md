# Market data implementation

Approved: Twelve Data, daily/EOD only, centralized initial 12-symbol US universe,
provider-backed reference metadata, PostgreSQL daily OHLCV, five-year initial
backfill, incremental updates, no new product features.

Increments: contracts/universe; adapter; schema/repository; ingestion; cached reads;
reference integration; product integration; freshness labels; tests; documentation.
No commits or pushes by the agent. Credentials must never appear in logs/errors.
Initial API check succeeded (two daily AAPL observations with volume).

Validation: deterministic adapter/ingestion/storage tests, existing suite, lint,
typecheck, migration check, production build, bounded live provider checks.

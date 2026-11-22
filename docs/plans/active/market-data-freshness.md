# Dependable EOD refresh

## Diagnosis

2026-11-21 audit: all 50 stored latest sessions = 2026-11-06. Last attempts and
successes = 2026-11-08 04:48–04:54 UTC, checked through November 6, zero recorded
per-symbol errors. Only Quality exists in local and remote workflows. Repository
Actions secret names list is empty. No automated refresh is configured in this
repository; there is no evidence of a failed provider request causing this gap.

## Scope

- Add a scheduled/manual Actions wrapper around the unchanged normal command.
- Preserve pacing, leases, incremental overlap and automatic revision protection.
- Run Tue–Sat 07:23 UTC to honor the existing buffered prior-day cutoff.
- Expose attempt/coverage metadata already persisted; shared Market/Screener dates
  and state counts, prominent Stock Detail session date, no healthy warning banner.
- Weekend-aware success-age tolerance; stale history/errors still override it.
- No provider calls during rendering, schema changes or new external service.

## Activation gate

User must add DATABASE_URL and TWELVE_DATA_API_KEY repository Actions secrets,
merge to default branch, enable Actions and configure failure notifications.
No GitHub settings/secrets were changed. No commit/push or remote dispatch made.
A completed local run cannot verify GitHub scheduling before this setup.

## Results

Normal local sync exited 0 after 493.5 seconds: 50 updated, all other counts zero.
All latest sessions advanced to November 20, checkedThrough also November 20.
63,683 rows; zero per-symbol errors or active symbol leases. Existing automatic
reconciliation/revision paths fetched full history for some symbols; no force flag.
Rendered Market/Screener/AAPL all show November 20, healthy without warning banners.

Lint/typecheck/253 tests/Webpack build passed; workflow YAML parses and regression
checks cover cron/cutoff in summer/winter, pipefail, normal command, concurrency,
weekend grace, stale histories, missing attempts, errors, empty and mixed coverage.
No GitHub workflow was dispatched because the required repository secrets are absent.

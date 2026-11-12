# Product coherence — frozen V1

Scope: presentation, terminology, accessibility and state explanations only. Preserve the Field Notes design and all analytics, provider, storage, auth and filtering semantics.

## Audit / classification

Must fix: elapsed-refresh warnings described as missing sessions; implementation labels and raw unavailable reasons; hover-only SMA explanations; inconsistent dates; positive styling for zero/missing returns; chart visible range changing on resize.

Worth polishing: shared expandable metric guidance; clear ranking vs anomaly wording; redundant nested evidence; consistent error panels/badges; mobile sign-in and chart priority; touch/focus targets.

Future / deferred: exchange-calendar logic, scheduled-refresh changes, new indicators/metrics, event explorer. None implemented.

## Increments

1. Session and unavailable-state presentation.
2. Metric help, tracked-stock language and anomaly clarity.
3. Responsive/interaction corrections and error consistency.
4. Regression tests and verification record.

Primary dates use a UTC-stable calendar formatter with year. Chart inspection/data tables retain ISO dates as precise financial data labels. Freshness status remains supplied by the existing storage reader; the UI does not infer an exchange holiday or claim the latest expected trading session. Readable latest stored session is intentionally used instead of claiming a current session.

## Completion / validation

- Lint and typecheck passed.
- Full test suite: 177 passed, 0 failed. Added five coherence regressions for session labels, metric guidance, neutral/unavailable values, freshness wording, and expanded anomaly evidence; updated the existing activity-table header assertions.
- Production build passed with `pnpm exec next build --webpack`.
- `git diff --check` passed.
- Responsive review covered 360, 390, 1280, 1440 and 1920 pixel layouts for stock analysis, Market and Screener without page-level overflow. Signed-out watchlist and mobile sign-in were also reviewed. Authenticated watchlist mutations still require a signed-in manual smoke test.
- Corrected chart resizing by preserving the visible time range. Triggered activity checks stay prominent; other checks are expandable to shorten the mobile stack.

Remaining limits: this UI pass does not refresh stored market data or add exchange-calendar scheduling. Session dates report the stored observation date, not today's date. No provider calls, database changes, metric/rule changes or authentication changes are part of this work. A final manual chart pointer/touch/keyboard and signed-in watchlist smoke test remains advisable on the user's browser/device.

Manual smoke test: inspect Market reasons and metric help; test Screener filters/reset and a no-match threshold; open a stock and resize/change chart ranges; inspect unavailable metric disclosures; check sign-in at 360px; sign in and create/rename/add/remove/delete a disposable watchlist. Confirm existing data/filter behavior remains unchanged.

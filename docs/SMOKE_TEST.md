# Manual release smoke test

Run this against the selected release mode with clearly labeled data. Keep screenshots limited to synthetic/non-sensitive accounts and data.

## Public routes

- [ ] `/market` loads; market rankings render and identify the latest stored session.
- [ ] Open a flagged stock from Market; its anomaly explanation shows the applicable evidence and baseline.
- [ ] Open Stock Detail, e.g. `/stocks/AAPL`; chart ranges and pointer/keyboard session inspection work.
- [ ] `/screener` loads; apply a filter, sort, and reset while URL state stays accurate.
- [ ] Apply a filter that returns no rows; the empty result state is clear and offers an obvious way to reset.
- [ ] Search and stock navigation work for a supported symbol.
- [ ] If data is stale, unavailable, or static demo data, the date/status label says so and never implies live data.

## Authentication and watchlist ownership

- [ ] `/sign-up` creates a test user and establishes a session on the configured origin.
- [ ] `/sign-in` succeeds for that user; invalid credentials do not authenticate.
- [ ] `/account` redirects signed-out users to sign-in and shows only the authenticated account.
- [ ] `/watchlist` supports create, rename, add, remove, and delete for the signed-in user.
- [ ] With two disposable test users, verify user B cannot read, mutate, or delete user A's lists/items by changing identifiers or submitting requests.
- [ ] Sign-out revokes the session; protected account/watchlist data is no longer shown.

## Responsive and operational checks

- [ ] Check Market, Stock Detail, Screener, sign-in, and Watchlists at 360–390px and a desktop width; no page-level horizontal overflow, and tables scroll within their own container.
- [ ] If live-provider mode is enabled, verify a scheduled EOD refresh, sanitized success/failure logs, retained last-good data on provider failure, and an alert for an incomplete run.
- [ ] If public demo mode is implemented later, verify the static as-of/demo label on Market and Stock Detail and confirm a page load does not invoke a provider.

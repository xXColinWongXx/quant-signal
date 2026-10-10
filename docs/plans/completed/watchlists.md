# Authenticated watchlists

Implement on feature/watchlists in separate logical commits. Do not commit or push automatically.

## Scope and decisions

Reuse Better Auth sessions, PostgreSQL/Drizzle tables, stock catalog, stock routes,
and calculateMetrics. Existing user foreign key, cascading deletion, and composite
watchlist-item primary key meet the requirements; no migration or dependency is needed.
All ownership comes from server sessions. Market prices and metrics remain transient,
synthetic data; only watchlist membership and catalog identities are persisted.
No new service or credentials. Existing DATABASE_URL, BETTER_AUTH_SECRET, and
BETTER_AUTH_URL are required for local authenticated use.

## Increments

1. Ownership-scoped persistence and transactional duplicate-safe insertion.
2. Validated authenticated commands and server actions.
3. Stock-page add control and first-list creation.
4. Watchlist management page with loading/error/empty/signed-out states.
5. Shared metric integration and sorting (unavailable values last both directions).
6. Isolated PostgreSQL lifecycle, ownership, validation, metric, and sorting tests.
7. Architecture/roadmap and verification notes.

## Validation

Run lint, typecheck, full tests, and production build. Test database operations in
PGlite using existing migrations, without touching the configured remote database.
Manually verify two-user isolation, expired sessions, CRUD, duplicate adds,
AAPL/MSFT demo metrics, NVDA unavailable states, sorting, and reload persistence.

## Completed validation

- `pnpm lint`: passed.
- `pnpm typecheck`: passed.
- `pnpm test`: 59 tests passed, including 17 new tests/subtests.
- `pnpm db:check`: passed; existing migrations/schema unchanged.
- `pnpm build`: blocked here by Google Fonts network access, then Turbopack's
  worker port binding restriction after retrying with network permission.
- `pnpm exec next build --webpack`: passed with network access for existing fonts.
- Production browser smoke test with dummy DB/auth settings: `/watchlist` shows
  sign-in/create-account links; `/stocks/AAPL` still shows chart/metrics and its
  add control returns the signed-out state. Temporary server stopped afterward.
- Signed-in CRUD/ownership and session expiry validated using isolated PGlite,
  including the real Better Auth session API. Full signed-in browser testing
  against the user's configured database remains a local manual check.
- No new packages, schema changes, migration, environment changes, or remote DB writes.

## Local manual test

1. Keep the existing DATABASE_URL, BETTER_AUTH_SECRET, and BETTER_AUTH_URL in
   `.env.local`. No new variables are needed. If setting up a fresh database,
   apply the existing migrations with `pnpm db:migrate`.
2. Start `pnpm dev`. Signed out, `/watchlist` should offer sign-in/signup and
   the AAPL add control should ask you to sign in.
3. Sign in. Open `/watchlist`, create Technology and Long term, and reload.
   Both lists should persist. Try a blank name; it must not be saved.
4. Open `/stocks/AAPL`, add it to Technology, and repeat: there should be one
   membership and an “already” message. Add MSFT and NVDA to the same list.
   Add AAPL to Long term too; memberships are independent.
5. Inspect `/watchlist`: AAPL/MSFT have demo metrics matching stock pages; NVDA
   has unavailable values. Relative volume is unavailable everywhere.
6. Click each sortable header twice. Values reverse order; unavailable values
   stay last. Stock links return to detail pages. Check the table on a narrow
   screen; it should scroll horizontally.
7. Under Manage watchlist, rename a list. Remove AAPL from one list and confirm
   it remains in the other. Cancel a delete, then confirm deletion of a test
   list; reload to check persistence.
8. Sign in as a different account in a separate browser profile: it must not
   see the first user's lists. Sign out with an old page open: saving must
   require authentication, without making changes.
9. For a disposable first-time test account, open AAPL before creating a list;
   create the first list through its add control, then add the stock.

## Separate commits

The metrics adapter was built before the management page to keep commit
prerequisites ordered. Each group below can be committed from the final working
tree. If already committed during implementation, skip that group. Run from the
repository root, stop on failure, and do not squash these commits.

```bash
# 1. Persistence
git add src/lib/watchlists/repository.ts
git commit -m "feat(watchlists): add ownership-scoped persistence"

# 2. Authenticated commands
git add src/lib/watchlists/commands.ts src/app/watchlist/actions.ts
git commit -m "feat(watchlists): add authenticated watchlist actions"

# 3. Stock integration
git add src/components/watchlists/mutation-form.tsx src/components/watchlists/add-to-watchlist.tsx 'src/app/stocks/[symbol]/page.tsx'
git commit -m "feat(watchlists): add stocks from detail pages"

# 4. Metric data and sorting
git add src/lib/watchlists/rows.ts src/lib/watchlists/sorting.ts
git commit -m "feat(watchlists): reuse metrics and add sorting"

# 5. Monitoring and management page
git add src/app/watchlist/page.tsx src/app/watchlist/loading.tsx src/app/watchlist/error.tsx src/components/watchlists/management.tsx src/components/watchlists/stock-table.tsx
git commit -m "feat(watchlists): build monitoring and management page"

# 6. Tests
git add tests/watchlists.test.mjs tests/watchlist-metrics.test.mjs
git commit -m "test(watchlists): verify ownership and monitoring flow"

# 7. Docs
git add docs/ARCHITECTURE.md docs/ROADMAP.md docs/plans/completed/watchlists.md
git commit -m "docs: document authenticated watchlist workflow"

git status --short
git log --oneline -7
```

After local testing and review, push once and create a PR:

```bash
git push -u origin feature/watchlists
gh pr create --base main --head feature/watchlists --title "feat: add authenticated watchlists" --body "Add user-owned watchlist CRUD, stock-page additions, and sortable metric tables using the shared quantitative engine. Reuse the existing schema and auth setup. Validation: lint, typecheck, 59 tests, Drizzle check, Webpack production build, and signed-out browser smoke test. Default Turbopack build was blocked by the validation environment's port restriction."
```

Use a merge commit when merging to preserve the separate commits. No automatic
commit, push, pull request, or merge was performed during implementation.

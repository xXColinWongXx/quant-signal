# Initial email/password authentication

Scope: Better Auth with the existing PostgreSQL/Drizzle client, email/password
forms, sign-out, session-aware header, and a server-protected account page.
No OAuth, email delivery, watchlist features, or market-data persistence.

- Extend users while preserving UUID IDs and existing foreign keys.
- Add sessions, accounts (password hashes), and verifications core tables.
- Backfill legacy null names before applying the new NOT NULL constraint.
- Load auth lazily; validate secret and trusted application origin server-side.
- Keep session validation on the server for protected data; header state is UX only.
- Validate lint/types/tests, generated migrations, and local auth UI.
- Apply and exercise migrations only against a disposable test database; never
  automatically migrate the configured Neon database during development checks.

External setup: PostgreSQL DATABASE_URL, a random BETTER_AUTH_SECRET of at least
32 characters, and BETTER_AUTH_URL. Email verification and password reset are
intentionally deferred until an email provider is configured. Initial rate
limiting uses Better Auth's process-local store; distributed deployments need a
shared rate-limit strategy before scaling to multiple instances.

## Validation and handoff

Completed: lint and typecheck; all 13 tests; Drizzle history check and no-drift
generation; migrations applied to isolated PGlite PostgreSQL including legacy
rows; credential/session lifecycle checks; browser anonymous redirect and forms.
Production build passed with `pnpm exec next build --webpack`. Default Turbopack
was blocked by the execution environment's internal port-binding restriction.

The configured Neon database and real environment secrets were not changed.
Apply committed migrations with `pnpm db:migrate` after setting the three
environment variables, then run the README local acceptance test.

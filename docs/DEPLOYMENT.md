# Deployment checklist

This is a release checklist, not an automated deployment. Choose the data mode before exposing the site. There is currently no public demo seed or mode; test fixtures are not application data.

## Public portfolio demo

- [ ] Obtain or create a static market dataset whose license explicitly permits public redistribution and display.
- [ ] Review its source, coverage, as-of date, attribution requirements, and any retention limits.
- [ ] Only after those rights are clear, load the permitted observations into the existing PostgreSQL OHLCV tables and use the existing metrics/anomaly pipeline. Display a clear as-of/demo label. Do not claim that static data is live.
- [ ] Do not include a Twelve Data key or copy Twelve Data responses into the repo, CI artifacts, or a public database without explicit permission for that use.

Until a permitted dataset is available, a publicly accessible application backed by Twelve Data should remain gated on written authorization for external display, derived metrics, storage/retention, attribution, and applicable exchange rights.

## Live-provider deployment

- [ ] Obtain written confirmation from Twelve Data for the specific plan/add-on and exchange coverage, including public external display, derived-data display, storage/retention, attribution, and update-delay requirements.
- [ ] Provision production PostgreSQL with backups and a restricted application role.
- [ ] Configure the required variables below in the hosting provider's server-side environment. Use separate production secrets and never use `NEXT_PUBLIC_` for credentials.
- [ ] Install from the lockfile using Node 24.20.0 and pnpm 11.24.0.
- [ ] Apply migrations deliberately with `pnpm db:migrate` against the production database. Verify migration status before enabling traffic; this project does not migrate on startup.
- [ ] Build and start the app. Confirm Better Auth uses the exact public HTTPS origin and that proxy/IP handling matches the host.
- [ ] Enable the `Daily market refresh` GitHub Actions workflow on the default branch. Add repository secrets `DATABASE_URL` and `TWELVE_DATA_API_KEY`; verify a manual dispatch and then a scheduled run. The Tue–Sat 07:23 UTC schedule covers Mon–Fri completed sessions using the existing after-02:00 New York cutoff. Enable failed-run notifications for the schedule owner and retain Actions logs. Do not configure a second overlapping scheduler. See `docs/MARKET_OPERATIONS.md` for limitations and retry instructions.
- [ ] Run the routes and workflows in [Smoke Test Checklist](SMOKE_TEST.md), including auth, ownership isolation, stale-data presentation, and mobile checks.

## Required environment variables

| Variable | Required for | Guidance |
| --- | --- | --- |
| `DATABASE_URL` | App, tests that opt into DB, migrations, sync | Production PostgreSQL connection string; use the host's SSL requirements. |
| `BETTER_AUTH_SECRET` | Authentication | Unique, stable, high-entropy production secret (at least 32 characters). Generate outside chat; do not reuse development value. |
| `BETTER_AUTH_URL` | Authentication | Exact public HTTPS origin, e.g. `https://quant-signal.example`; no path suffix. Locally use the exact origin you open. |
| `TWELVE_DATA_API_KEY` | Live-provider ingestion only | Server-side secret for the external scheduled `market:sync` command. Public display rights are a separate requirement. |

The first three are required by the web application. `TWELVE_DATA_API_KEY` is required for live refresh, not for rendering persisted market pages. No real credentials belong in `.env.example`, source control, screenshots, or logs.

## Release checks

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm db:check
pnpm build
```

The CI workflow runs these repository checks without production credentials. A successful CI build does not prove production database connectivity, provider permission, scheduler operation, or browser workflows.

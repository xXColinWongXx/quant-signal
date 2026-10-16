This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Use Node.js 24 (pinned in `.nvmrc`) and the pnpm version specified in
`package.json`. With nvm installed:

```bash
nvm install
nvm use
node --version
pnpm install
pnpm dev
```

Run `nvm use` in each new terminal before running project commands. The tests
import TypeScript directly using Node 24's built-in support; older Node versions
can fail with `ERR_UNKNOWN_FILE_EXTENSION` for `.ts` files.

Validation:

```bash
pnpm test
pnpm lint
pnpm exec next typegen
pnpm exec tsc --noEmit --incremental false
pnpm build
```

The production build currently needs network access to download Google Geist
fonts through `next/font`.

Other ways to run the development server (with the same Node version):

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## PostgreSQL and Drizzle

The schema includes `users`, `stocks`, `watchlists`, and `watchlist_items`, plus
Better Auth core tables (`sessions`, `accounts`, `verifications`), daily prices, and
market refresh state. Watchlists and provider-backed daily market data are implemented.

1. Create an empty PostgreSQL database named `quant_signal` on your local server
   (or use a dedicated development database from a PostgreSQL provider). Your
   database role must be able to create tables and the migration tracking schema.
2. Copy `.env.example` to `.env.local` if you do not already have that file. If it
   exists, add `DATABASE_URL` without replacing your other settings.
3. Replace the placeholder user, password, host, port, and database with your
   actual values. URL-encode special characters in credentials. For hosted
   PostgreSQL, use the provider's connection string and required SSL settings.
   Never commit `.env.local` or put the URL in a `NEXT_PUBLIC_` variable.
4. Run `nvm use`, `pnpm install`, then `pnpm db:migrate`.

Next.js loads environment files for the app. Drizzle Kit uses `@next/env` to load
those same files, including `.env.local`; an already exported `DATABASE_URL`
takes precedence. Database configuration never prints the connection string.

### Migration workflow

```bash
# After editing src/db/schema.ts; no running database is required:
pnpm db:generate --name=describe_schema_change
# Inspect the generated SQL and commit it with its drizzle/meta files.
pnpm db:check
# Apply pending migrations to the database selected by DATABASE_URL:
pnpm db:migrate
# Optional: open the database browser against that same database:
pnpm db:studio
```

The initial migration is already checked in; you do not need to generate it
again. `db:migrate` applies pending migrations and records them in Drizzle's
migration journal in PostgreSQL. It does not create the database itself.
`db:check` validates migration-history consistency; it does not connect to
PostgreSQL or confirm that migrations have been applied. Review generated SQL
before applying it. Do not edit already-applied migrations; generate a new one.

Import `getDb` from `@/db` in server-side code when persistence is needed.
The client and small connection pool are created lazily and reused across hot
reloads. Generating migrations works offline. A real PostgreSQL connection is
needed for market pages, authentication, watchlists, migrations, and Studio. Migrations are an explicit deployment step, never run during page loads.

Schema decisions:

- Users have UUID IDs, unique emails, required names, verification status, and
  creation/update timestamps. Better Auth manages new credential users.
- Stocks use the symbol as their key; sector and industry are optional. Future
  writes should preserve the catalog's uppercase-symbol convention.
- Watchlists belong to users. Deleting a user removes their watchlists and items.
- Each `(watchlist_id, symbol)` pair is unique. Notes are optional. Referenced
  stocks cannot be deleted while watchlist items still use them.
- Timestamps use PostgreSQL `timestamptz`. No prices or metrics are persisted yet.


## Email/password authentication

Better Auth uses the existing Drizzle/PostgreSQL client. The API is mounted at
`/api/auth/[...all]`; `/sign-up` and `/sign-in` use the same-origin React client.
`/account` validates the session on the server before returning profile data and
redirects anonymous users to `/sign-in`. The header's session state is only UI,
not an authorization boundary. Sign-out revokes the database session and clears
the browser cookie. Sessions last up to seven days and refresh after one day;
there is no client-cookie session cache.

### External setup

No Better Auth cloud account, OAuth provider, or mail service is required.
Use your existing **development** PostgreSQL database. For Neon, open your
project's **Connect** dialog, select the development branch/database/role, and
copy the PostgreSQL connection string, including its required SSL parameters.
Do not share that string in chat or commit it.

Add these variables to `.env.local` (preserve any existing settings):

```dotenv
DATABASE_URL=postgresql://YOUR_USER:YOUR_PASSWORD@YOUR_HOST:5432/quant_signal
BETTER_AUTH_SECRET=REPLACE_WITH_A_RANDOM_SECRET_OF_AT_LEAST_32_CHARACTERS
BETTER_AUTH_URL=http://localhost:3000
```

Run `openssl rand -base64 32` locally and replace the secret placeholder with its
output. Keep this secret stable across restarts. For deployment, configure the
same variable names in the hosting provider's environment settings, use the
actual HTTPS origin, and generate a separate production secret. None of these
variables should have a `NEXT_PUBLIC_` prefix. Always open the exact configured
origin locally; `localhost` and `127.0.0.1` are different cookie origins.

### Apply and run

```bash
nvm use
pnpm install
pnpm db:check
pnpm db:migrate
pnpm dev
```

Both migrations are committed. `db:migrate` applies only pending migrations; do
not rerun the initial SQL manually or regenerate it for setup. The auth migration
adds three tables and user fields, and replaces legacy NULL names with
`QuantSignal user` before requiring names. It preserves user IDs and existing
watchlist relationships. Legacy database rows do not gain passwords automatically;
new credentials must be created through Better Auth.

### Local acceptance test

1. Open `http://localhost:3000/account` in a signed-out/private browser. Expect a
   redirect to `/sign-in`, with no profile information exposed.
2. Open `/sign-up`, enter a name, a test email you control, and a password of
   12–128 characters. Successful signup signs in and opens `/account`.
3. Reload `/account`; the profile should remain available. The header shows
   Account and Sign out.
4. Sign out. Opening `/account` again should redirect to `/sign-in`.
5. Sign in with the same credentials; then sign out and try an incorrect password.
   Expect a helpful error and no session. Duplicate signup must not create a second user.
6. Use a private browser to confirm that the signed-in session is not shared.

Validation:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm db:check
pnpm build
```

Auth tests apply both migrations to an isolated in-memory PostgreSQL engine
(PGlite), including a legacy user/watchlist fixture, and exercise signup,
password hashing, sign-in, invalid credentials, sign-out, expiration, and origin
checks. They do not read `.env.local`, connect to Neon, or modify your database.
A successful local acceptance test is still needed to verify your Neon connection.
The auth iteration also passed a production build with
`pnpm exec next build --webpack`; default Turbopack was blocked by an internal
port-binding restriction in the agent execution environment.

### Initial limitations

Email verification, password reset, OAuth, and profile editing are not configured.
Email addresses are therefore unverified. The core verification/token columns
are included for Better Auth compatibility, not as enabled product features.
Passwords are hashed by Better Auth; no application code stores plaintext passwords.
Rate limiting is enabled with Better Auth's process-local store. Before deploying
multiple instances, configure shared rate limiting and trusted proxy/IP handling
for your hosting environment. No database migration runs automatically on startup.

## Real daily market data

Use Node 24.20+. Keep `DATABASE_URL` and `TWELVE_DATA_API_KEY` in `.env.local`.
Never use a `NEXT_PUBLIC_` key or commit credentials. Twelve Data display/storage
permissions must be confirmed separately before public deployment.

```bash
pnpm db:migrate
pnpm market:sync                  # all configured securities, paced requests
pnpm market:sync AAPL MSFT        # optional subset
pnpm market:sync --reconcile      # explicit five-year reconciliation
pnpm dev
```

The supported US universe is configured once in `src/lib/stocks/universe.ts`.
Provider reference metadata and daily OHLCV are persisted separately. The first
sync downloads approximately five years; later runs fetch a recent overlap and
new sessions. Same-cutoff successful runs use a six-hour cache; later runs can pick up delayed publication. Full reconciliation is
also performed monthly or after an overlapping adjusted price changes.

Pages read PostgreSQL and never trigger downloads. Without ingestion, history and
reference metadata are unavailable. Refresh failures retain stored observations
and show freshness warnings. Rerunning after an error waits for a 15-minute retry
backoff. An interrupted job lease expires after ten minutes.

Data is daily/EOD, not real-time. Schedule the command on your existing deployment
infrastructure after 02:00 America/New_York, allowing retries for delayed provider
publication. This repository does not provision a hosted scheduler. See
`docs/ARCHITECTURE.md` for cutoffs, retention, adjustment, and freshness assumptions.

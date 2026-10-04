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

The initial schema contains only `users`, `stocks`, `watchlists`, and
`watchlist_items`. Authentication and watchlist application features are not
implemented. Existing stock search and detail pages still use demo data.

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
reloads. No database is needed to render the current demo pages or to generate
migrations. A real PostgreSQL connection is needed for queries, migrations, and
Studio. Migrations are an explicit deployment step, never run during page loads.

Schema decisions:

- Users have UUID IDs, unique emails, optional names, and creation timestamps.
  Email normalization belongs in the future authentication layer.
- Stocks use the symbol as their key; sector and industry are optional. Future
  writes should preserve the catalog's uppercase-symbol convention.
- Watchlists belong to users. Deleting a user removes their watchlists and items.
- Each `(watchlist_id, symbol)` pair is unique. Notes are optional. Referenced
  stocks cannot be deleted while watchlist items still use them.
- Timestamps use PostgreSQL `timestamptz`. No prices or metrics are persisted yet.

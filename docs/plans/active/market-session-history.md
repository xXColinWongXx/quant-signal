# Historical Market sessions

Status: implemented in the working tree (30 November 2026), not yet committed or reviewed. This extends the Market workspace into a browsable archive of stored sessions. It is a functional extension, not a redesign: the Session Archive language and the semantic direction colours (`docs/DESIGN_LANGUAGE.md` §3.1) are unchanged.

## Requirements

- Market defaults to the latest stored session. Users can step to the previous or next stored session, pick any selectable session, and return to the latest.
- Historical mode is clearly distinguished from the latest view, and navigation is disabled at both boundaries.
- The selected session lives in a shareable URL and is validated on the server. An invalid or unavailable date is never silently replaced.
- Every Market section is computed as of the selected session from observations through that session only:
  - summary and breadth
  - the Brief
  - leaders
  - the activity map
  - the activity table
  - coverage
- Opening a security keeps the session. Stock Detail can show the same point-in-time view and links back to it.
- No provider requests, migrations, precomputation, new dependencies or parallel calculation engine.

## Architecture

The engine already supported as-of dates:
- `calculateMetrics(history, asOf)` and `calculateAnomalies(history, asOf)` exclude later observations through `observationWindow`.
- `historicalContext` truncates at its `asOf`.
- The Brief, breadth, leaders and map all key off the rows' shared `metrics.asOf`.

So historical mode is a **point-in-time slice of stored history fed through the unchanged pipeline**.

| Piece | Where | What it does |
| --- | --- | --- |
| Session catalogue | `src/lib/market-data/sessions.ts` (`sessionCatalog`) | Builds the list of sessions from stored coverage (see availability rules). |
| Selection | `selectSession`, `navigationFor` | Validates `?date=` and returns `selected`, `invalid`, `unavailable` (with the neighbouring sessions as offers) or `out_of_range`. Previous and next come from the stored list, never from calendar arithmetic. |
| Point-in-time prices | `pricesAsOf` | Removes observations after the session and rebuilds the quote with `quoteFromHistory`. Storage reads (`pricesFromStorage`) use the same function, so latest and historical quotes are built identically. |
| Query | `getUnusualActivity(..., { asOf, historical })` | Applies `pricesAsOf` to every security before any calculation. The existing metric, anomaly, Brief, breadth, leader and map code then runs unchanged. `historical` drops latest-refresh freshness from rows (see freshness). |
| Storage | `repository.recentHistories(symbols, count, through)`, `repository.sessionCoverage(symbols)` | The existing lateral per-symbol tail gains an optional `date <= through` bound. The coverage query is one grouped count. Both use the existing `(symbol, date)` primary key. |
| Batch | `loadSupportedPrices(depth, through)`, `loadSessionCatalog()` | Unchanged three-query batch, bounded at the session. |
| UI | `SessionNavigator` (stage row) and `SessionPicker` (client select) | See the UI section. |
| Links | `stockHref`, `marketHref` | Historical Market sections pass `session` into every stock link. The latest view keeps plain URLs. |

The bounded database read is an optimisation only. Correctness comes from `pricesAsOf` in the query, which also covers the per-symbol fallback path and the test loaders.

## Session availability rules

- **A session is a stored date, not a calendar date.** A date is a market session when at least half the tracked universe (25 of 50) has a stored valid close (`close > 0`). Weekends, exchange holidays such as 26 Nov 2026 (Thanksgiving), missing provider days and stray partial bars are therefore never offered.
- **Selectable sessions** start once 82 market sessions exist through the date. That is `activityHistoryDepth` (81, the volatility-percentile warm-up) plus one for the Brief's preceding session, so every selectable session has full baseline depth available.
- With the current data, sessions run from Mon, Mar 21, 2022 to Fri, Nov 27, 2026: 1,178 selectable sessions.
- **Date outcomes:**
  - a malformed or repeated `date` parameter is reported as an unrecognised date
  - a valid date that is not a session (weekend, holiday, missing or partial) is reported with the previous and next selectable sessions offered as links
  - a stored session without full baseline depth says so
  - a date before the first stored session or after the latest is reported as outside the stored range
- Nothing is substituted in any of these cases.

## As-of calculation semantics

- Every security's history is truncated at the selected session before calculation. Baselines use the full prior depth: an 81-observation tail ending at the session, plus one for the Brief. A display date never shortens a baseline.
- **Security with no observation on the selected session.** The existing engine still analyses that security's latest available date. Breadth counts it as "Unavailable / other session". Leaders and the activity map exclude it, because both require the shared session. The Brief marks it unavailable: "Latest comparison session is missing" (or "Previous …"). It is never counted as normal or cleared.
- **The Brief** compares the selected session with the latest stored date before it among the securities (unchanged methodology). Mon, Nov 23 compares with Fri, Nov 20, and Fri, Nov 27 compares with Wed, Nov 25.
- **Unchanged:** definitions, thresholds, units and missing-data semantics. The current anomaly configuration is applied to past sessions.

## Freshness and coverage

- **Latest view:** unchanged freshness disclosures. A `?date=` equal to the latest session is treated as the latest view and keeps freshness, but its URL stays pinned to that date.
- **Historical view:** row freshness is omitted, because it describes the latest refresh, not the chosen date, so no "stale" warning appears for an intentionally old session.
  - The Brief shows **historical session coverage**: "N of 50 tracked stocks observed on this date · stored data runs through …".
  - Missing observations are listed as unavailable and "not counted as normal".
  - Failures and unavailable rules stay visible as before. The footer's dataset notice still describes the stored data source.

## UI

- The stage row sits between the dateline and the Market reading:
  - **Mode reading:** "Historical session" (with a paper left rule) or "Latest stored session", the date at statement size, and the position ("2 stored sessions before the latest, Fri, Nov 27. Calculated only from observations through this session.").
  - **Controls:** "← Previous" and "Next →" text links, each with its neighbour date, a "Session" select grouped by month, a "View" submit, and "Return to latest →|" in historical mode.
- Boundaries are `aria-disabled` spans with an "Earliest" / "Latest" caption. The select is a native control in a GET form, so it needs no JavaScript and works with the keyboard. It is keyed by date so client navigation updates it.
- **Historical wording:**
  - the dateline reads "Market / Historical session"
  - the count reads "flagged as of this session"
  - the table heading reads "Unusual activity in this session"
  - the Brief reads "No configured conditions met in this session"
- Typography, surfaces and layout are unchanged. Semantic colour is used only where it already marks price direction.

## Cross-page continuity

- **Stock Detail.** `/stocks/[symbol]?date=YYYY-MM-DD` is the same page over `pricesAsOf` history: quote, change, volume study, chart, metrics, rules, guided analysis and similar past events.
  - Freshness is replaced by a historical notice with "Back to Market · <date>" and "<symbol> · latest stored session".
  - The date goes through the same validation. A security without an observation on that session gets an explicit statement, not an earlier session.
- **Similar past events.** In historical mode these are labelled "As known on <date>". Matches and forward outcomes use only sessions stored through the date, so recent matches may have incomplete horizons. Retrospective outcomes after the date ("what happened next") are deliberately not shown; see deferred work.
- **Returning.** Every Market link to a stock carries the date, and the stock page links back to the same Market session.
- **Screener.** Not extended. Supporting it would need a historical `screenRows` input, URL state merging with filters and census wording. It is proposed as a follow-up rather than shipped half-done. The Screener and Watchlists continue to show the latest session.

## Performance

Production build (`next start`), local PostgreSQL, five requests each:

| Request | Time | Page (raw / gzip) |
| --- | --- | --- |
| `/market` (latest) | 0.41–0.48 s | 431 KB / 61 KB |
| `/market?date=2026-11-24` | 0.52–0.61 s | 471 KB / 65 KB |
| `/market?date=2024-06-14` | 0.50–0.57 s | 383 KB / 56 KB |
| `/market?date=2026-11-22` (not a session) | 0.08–0.12 s | 19 KB |
| `/stocks/NVDA` | 0.51–0.57 s | 441 KB / 74 KB |
| `/stocks/NVDA?date=2024-06-14` | 0.25–0.32 s | 215 KB / 46 KB |

- **Historical Market** costs about 0.1 s more than latest. The catalogue query (one grouped count over about 59k rows) runs before the bounded batch, because the date must be validated first. The batch itself is the same three queries with a `date <=` bound on the existing primary-key index. No per-symbol queries are added.
- **The session select** first rendered 1,178 server options. The options appeared both in the HTML and in the React Server Components (RSC) payload sent alongside it, about 160 KB in total. `SessionPicker` now receives only the date strings, which cut `/market` from 532 KB to 431 KB.
- **Not done:** cross-request caching of the catalogue, and running the catalogue and batch queries in parallel. Both are possible later. Caching would need invalidation after `market:sync`.

## Quantitative limitations

- **Survivorship bias:** the current 50-symbol universe is applied to every past date. Securities that left or joined an index are not modelled.
- **Provider-adjusted history:** stored prices are split-adjusted as of their last reconciliation. A past session shows today's adjusted series, not what was published on that date.
- **Missing sessions** are inferred only from stored coverage. A provider gap that affects at least half the universe removes that date from the list.
- **Configuration drift:** today's anomaly configuration is applied to past sessions.

## Tests

`tests/market-session-history.test.mjs` (14 tests) covers:
- catalogue rules: majority coverage, holidays, stray bars, baseline gating
- selection: invalid, repeated, weekend, holiday, insufficient history and out-of-range dates, with no substitution
- navigation boundaries
- `pricesAsOf` immutability and quote rebuilding
- **the look-ahead regression:** appending tripled future prices and twentyfold volumes leaves rows, metrics, anomalies and the Brief identical
- historical snapshots equal to the engine run directly with the same `asOf`, with full baseline depth
- historical Brief transitions (new, cleared, unavailable for a missing previous session) and the preceding-session choice
- breadth, leaders and map sharing the session, with missing observations excluded
- freshness dropped only in historical mode
- URL helpers
- navigator rendering and accessibility
- the historical coverage notice
- Market page states (latest, historical, invalid, weekend with offers, out of range, insufficient history)
- Stock Detail point-in-time rendering, the back link, and the missing observation

`tests/universe-batching.test.mjs` adds a PGlite test of the real SQL. The bounded `through` tail is still three queries, stops at the session and keeps full depth, and gives the same report as a full-history read. `sessionCoverage` does not count a null close. Existing page tests now pass `searchParams`.

## Deferred

- **Historical Screener** (separate phase, see cross-page continuity).
- **Retrospective view on historical Stock Detail.** A clearly separated "what happened after <date>" block, using data available today.
- **Catalogue caching** and the concurrent catalogue and batch read.
- **Watchlists:** session-aware watchlist links.

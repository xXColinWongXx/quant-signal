# Semantic colour and incremental UI refinement

Branch `polish/semantic-color-and-ui`, 28 November 2026. Refinement, not redesign: the Session Archive identity, layouts, typography, motion and landing page are unchanged. The rules this adds are in `docs/DESIGN_LANGUAGE.md` §3.1.

## Issues found in the review

Every route was reviewed rendered at 1440 px and 390 px, signed in with the disposable test account: landing, Market, Screener, Stock Detail, Watchlists, Learn, Glossary, Account and the route states.

Actual problems:
1. **Run-together footer links.** "Reading monitored activityMetric definitions" (Watchlists), "Read the evidenceMetric definitions" (Stock Detail) and the Screener equivalent had no gap. The base `.reference-links` layout was removed with the legacy CSS.
2. **Numeric headings misaligned** in Market's unusual-activity table. Headings sat left while figures were right-aligned, so "Relative volume" started about 160 px from its numbers.
3. **Screener headings broke at the hyphen** ("Return z-" / "score", "Volume z-" / "score") and "1D return" wrapped word by word.
4. **The "Source & timing" disclosure** had no `+` / `−` glyph outside Market, so it did not read as expandable.
5. **Direction was hard to scan.** Returns relied only on a leading `+`/`-` in dense tables. Candles were ink on ink, and volume bars were silver/gray with no key.
6. **Inconsistent direction plumbing.** Three mechanisms (`text-teal-800`/`text-red-700`, `sign-positive`/`sign-negative`, and inline ternaries) all forced back to ink. Teal-800 also styles ordinary links, so it could not be recoloured safely.

Preferences, not problems (left alone): the watchlist mobile symbol column is narrow but legible, the `Activity ⓘ` heading styling differs slightly from the `Definition` links, and volume-study bars are uniform gray.

## Changes and rationale

- **Tokens:** `--up-stage`, `--down-stage`, `--up-paper` and `--down-paper` in `globals.css`, mirrored by `directionColors` in `src/lib/semantic-colors.ts` for canvas charts.
  - The brief's candidate colours are kept on the stage (8.0:1 and 6.5:1 contrast). On paper they fail (2.1:1 and 2.6:1), so paper uses deeper versions of the same hues (5.4:1 and 5.6:1).
  - `directionClass()` is now the only way to assign `.value-up` / `.value-down`. The three old mechanisms are removed.
- **Returns** (1D, 5D, 20D) are coloured in every table and ranking, through `MetricValue` (Market activity table, leaders, Brief, Screener), the watchlist table and the Stock Detail Performance group.
- **Neutral values stay neutral:** relative volume, z-scores, volatility and percentiles. A test enforces this.
- **Stock Detail daily change** on the stage, and the **Advancing / Declining** breadth counts on Market.
- **Session field** (Market):
  - Hue now gives direction. Full strength means flagged and muted means not flagged, so the flag encoding survives.
  - The caption explains both.
  - The endpoint readings are coloured.
- **Candles:** hollow green up and filled red down, so fill still encodes direction in greyscale. The last-price line stays ink. It had turned red after a down-candle, contradicting a positive 1D return.
- **Volume bars** take the same hues at 30% opacity.
- **Chart key:** a new line states that candles and volume compare close with open, while the 1D return compares with the previous close. On 27 Nov, NVDA closed below its open (red bar) but above the prior close (+0.80%).
- **Price line stays ink.** Colouring a window by net direction implies a verdict on the period, and the neutral line reads better under the coloured volume.
- **Historical forward outcomes stay neutral**, because green would read as an expected gain. Price vs SMA, metric-change rankings, census, roster, volume study, education and the landing also stay neutral.
- **Fixes for issues 1–4:**
  - a base `.reference-links` flex layout with a gap
  - right-aligned numeric headings in the activity table
  - Screener heading phrases kept whole (they wrap only at " · ")
  - a `+` / `−` glyph on every data notice

## Screenshots

In `docs/plans/active/semantic-color-review/`:
- `before/` and `after/`: full pages at 1440 px (`-desktop`) and 390 px (`-mobile`) for Market, Screener, NVDA, Watchlists, Learn and Account. Captured from headless Chrome with reduced motion, against the same stored session (27 Nov 2026).
- `compare-*.jpg`: side by side for the Market session field, Market activity table, Screener results, Stock opening, Stock chart and context, and the Watchlist table.

## Deferred for separate approval

- **Typographic minus.** `Intl` output prints `-0.88%` with a hyphen-minus, while the stock quote and the design language use `−`. Switching all formatted values touches many tests and copy, so it needs its own change.
- **Return direction on the session field for colour-blind users** relies on position above or below the line, which is adequate. A deuteranopia simulation pass across all charts would confirm the hue pair.
- **Watchlist table on mobile:** the sticky symbol column is cramped at 390 px. A layout change, not a refinement.
- The candle-chart key could become an interactive legend. That is a new component, so it is not included.

## Validation

- `pnpm lint`, `pnpm typecheck`, `pnpm test` (284 tests, including the new `tests/semantic-color.test.mjs`) and `pnpm build` pass.
- The new tests cover:
  - sign logic and neutral zero/null values
  - returns-only colouring
  - CSS/TypeScript token sync and contrast
  - volume direction including missing open
  - a monochrome landing
- `product-coherence.test.mjs` now asserts the new class names, with the same assertions as before.
- Browser: Market, NVDA (line and candles), Screener and the signed-in Watchlist at 1440 and 390 px. No horizontal overflow and no console errors.

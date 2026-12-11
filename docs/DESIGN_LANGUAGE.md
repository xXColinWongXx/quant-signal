# QuantSignal Design Language

The visual rules for every QuantSignal surface: the landing page, the analytical workspace, education and account pages. The Session Archive landing (`src/components/landing/session-archive/`) is the reference implementation. When a page and this document disagree, the page is wrong.

## 1. Premise

**The data is the artwork.** QuantSignal presents a research archive of market observations. Every visual is built from the material the product actually measures: sessions, volumes, returns, baselines and thresholds. Nothing is decoration laid over it.

The tone is a research instrument publishing its findings: calm, exact, slightly austere, and confident with empty space. It is not a fintech dashboard, a trading terminal or a marketing site.

The language is also an honesty language. Austerity keeps the product from looking like it is selling a signal. Provenance (synthetic vs stored, session date, freshness) and interpretation limits are always visible. Nothing implies prediction.

## 2. Material: stage and paper

Two materials carry every layout.

- **Stage** (`#111111`, raised areas `#242424`): the dark environment the user moves through. It holds navigation, scene openings, statements, transitions and large-scale visuals.
- **Paper** (`#F2F2EF`): a document laid on the stage. Paper is where evidence is read closely: reports, tables, calculations, forms.

Moving from stage to paper is the main contrast event, so use it deliberately. A paper sheet is a complete object: dateline header, title, body and a footer of provenance and limits. It is never a grid of small cards.

## 3. Colour

| Token | Hex | Role |
| --- | --- | --- |
| Ink | `#111111` | Stage; text on paper |
| Graphite | `#242424` | Raised stage areas, inactive marks on stage |
| Gray | `#777777` | Rules on paper, secondary marks, disabled |
| Silver | `#C8C8C8` | Secondary text on stage, hairlines, baselines |
| Paper | `#F2F2EF` | Documents; primary text on stage |

- Hierarchy comes from value contrast, never hue. Active means the full-contrast value. Inactive means silver on stage and gray on paper.
- **There is no accent colour.** Do not use blue selection, teal links or orange flags. Navigation, branding, links, selection, status and flags stay monochrome. Sign and status are carried by glyphs (`+` / `−`, `↑` / `↓`), weight, fill versus outline, position relative to a baseline, and words.
- The one exception is §3.1: a pair of functional data colours for price direction. They are not brand colours.
- Any other hue must encode one meaning and must be decided explicitly.

### 3.1 Semantic direction colour

Decided 28 November 2026. Green and red mark **the direction of a price move** and nothing else. They are data colours, not accents.

| Token | Hex | Surface | Contrast |
| --- | --- | --- | --- |
| `--up-stage` | `#78B69A` | Stage `#111111` | 8.0:1 |
| `--down-stage` | `#D48080` | Stage `#111111` | 6.5:1 |
| `--up-paper` | `#2B6E50` | Paper `#F2F2EF` | 5.4:1 (5.0:1 on the hover shade) |
| `--down-paper` | `#A33F3C` | Paper `#F2F2EF` | 5.6:1 (5.1:1 on the hover shade) |

- The brief's candidates (`#78B69A`, `#D48080`) are used as-is on the stage. On paper they fall to 2.1:1 and 2.6:1, so paper uses deeper versions of the same hues.
- Components use the contextual `--up` / `--down` (paper by default, stage inside `.market-opening` and `.stock-opening`) through the `.value-up` / `.value-down` classes.
- Assign the classes only with `directionClass()` from `src/lib/semantic-colors.ts`. Zero, unavailable and non-finite values stay neutral.
- Canvas charts cannot read CSS variables, so they import `directionColors` from the same file. A test keeps the CSS tokens and the TypeScript values identical and checks contrast.

**Colour these:**
- Price returns (1D, 5D, 20D) in tables, rankings, the Brief and the Stock Detail quantitative context, through `MetricValue` with `format="return"`.
- The Stock Detail daily change.
- The Advancing and Declining breadth counts.
- The session field marks on Market. Hue gives direction (above or below the line already encodes it); full strength means flagged, muted means not flagged.
- Candles: hollow green up and filled red down, so fill still carries direction without colour.
- Volume bars under the price chart, at 30% opacity.

- Historical forward outcomes (Similar past events) may use the same muted direction tokens with signed values, a zero reference, sample sizes and explicit historical-only wording. They never indicate expected gains.

**Keep these neutral:**
- Relative volume, z-scores, volatility, percentiles, anomaly conditions and flags. A high value is not "good" and a negative z-score is not "bad".
- The price line. Colouring a whole window by its net direction implies a verdict on the period, so the line stays ink. The last-price line on candles also stays ink.
- Price versus SMA, metric change rankings ("before → after"), the screener census, the watchlist roster, the volume study, education visuals and the whole landing page.

**Rules:**
- Colour never travels alone. Every coloured value keeps its printed sign, its position relative to a baseline, or its fill. Direction must be readable in greyscale.
- Colour describes what happened, never what to do. Do not use it for recommendations, opportunities, "good"/"bad" judgements or forecasts.
- Never colour backgrounds, rows, panels, badges or glows. Colour is for text and data marks only.
- Candles and volume compare a session's close with its **open**. The 1D return compares with the **previous close**, so the two can differ. The chart key states this.

## 4. Typography

One family: Geist, with Geist Mono only where tabular alignment truly needs it.

| Role | Size (desktop) | Weight | Tracking / leading |
| --- | --- | --- | --- |
| Display (scene headlines, key readings such as `2.40×`) | clamp(64px, 8.7vw, 160px) | 500–550 | −0.055em to −0.075em / 0.9–0.95 |
| Statement | 32–62px | 400–500 | −0.04em / 1.08–1.15 |
| Section heading | 38–88px | 500 | −0.055em / ~1 |
| Subheading | 24–29px | 500 | −0.025em / 1.1 |
| Body | 15–16px | 400 | normal / 1.5–1.6 |
| Annotation (labels, datelines, captions, units) | 12–14px | 400 | normal |

- Scale contrast is the drama. Pair very large type with very small annotation and avoid an undifferentiated middle.
- Headlines are short declarative statements, usually two lines. Do not use italic accent words, exclamation marks or marketing adjectives.
- Important numbers are objects. Set a reading large and alone, with its unit at about half size (`2.40×`). Use tabular figures for every column of numbers.
- Annotations identify metrics, dates, units or provenance. Use concise labels such as "Relative volume" and "Synthetic teaching example"; omit decorative terminology.
- Never go below 12px. Interactive text is at least 13px.

## 5. Composition

- **Asymmetry on an offset grid.** Indent headlines, let statements alternate positions and let marginal notes sit in a narrow outer column. Centred symmetric layouts are the exception.
- **Hairlines, not containers.** Use 1px rules, a single left border to mark a reading, square corners and no shadows. Do not use rounded cards, pills, badges, filled chips or icon boxes.
- **Vary density.** A sparse statement, then a dense document, then an open scene. Empty space must look chosen. A void that looks like something failed to load is a bug.
- **Controls are typographic.** Actions are underlined text links, or a label with a `+` / `↓` / `→` glyph on a hairline. There is at most one primary action per view. Tabs are large type with `+` / `−` states. Form fields are bottom-ruled, not boxed.
- **Bleed and scale.** Visuals may run to the viewport edges. Do not shrink a visual into a frame when it can occupy the scene.

## 6. Data visualisation

- Draw with the archive vocabulary: thin vertical marks, bars, hairline baselines (dashed for reference values) and the single highlighted observation (full-contrast, slightly wider).
- Every chart states its comparison: what the baseline is, how many sessions it covers and which session is observed. The observed session never sits inside its own baseline.
- Monochrome encodings: the observation in paper or ink, the baseline in silver or gray, unavailable values as an explicit gap with a label (never zero). Price direction may add the §3.1 colours.
- Prefer small exact visuals beside their numbers over large decorative charts. Do not use oversized scatterplots, gradients or 3D.
- Label illustrative data at the point of display ("Synthetic names & values", "Not live market data"). Real data carries its session date and source.

## 7. Motion

- The site is one continuous composition that changes with scroll. Native scroll only, with no scroll-jacking.
- **Independent layers:** background, headline lines and readings travel at different rates to create depth.
- **Reveal, don't fade.** Statements rise line by line inside masks (110 ms stagger). Measurements build session by session, with the observation last. Documents settle into place. Easing is long and decelerating, around `cubic-bezier(.16, 1, .3, 1)` over 0.8–1.2 s.
- **Motion carries order:** baseline → observation → interpretation. Cut any animation that doesn't explain something.
- **Hover is small and precise:** a short translate, a `+` rotating 90°, an underline drawing in (≈0.3 s).
- **Analytical pages animate less.** Reserve scroll choreography for scene openings and transitions. Tables, forms and charts respond instantly.
- Respect `prefers-reduced-motion`. On scroll-choreographed pages, also provide a manual pause. All content must be fully visible without motion.

## 8. Voice

- Every visible phrase must identify information, explain methodology or limitations, support interpretation, guide an action, communicate state or establish necessary hierarchy. Remove copy that serves none of these purposes without automatically replacing it.
- Use concise, factual language. Avoid abstract slogans, narrative transitions, redundant subtitles and decorative eyebrow headings. Preserve useful empty space and the established composition.
- Consolidate repeated disclosures while retaining synthetic-data labels, session dates, freshness, missing-data states, metric definitions and historical limitations.
- Precise labels from METRICS.md (Large Price Move, High Relative Volume). Do not use "signal", "whale", "smart money", "institutional" or "bullish".
- A ranking is not a flag. Historical outcomes are not forecasts. Say so where confusion is possible.

## 9. Translating the language to the analytical workspace

Decisions (27 November 2026): the workspace uses **paper on stage**, signs were **strict monochrome** (amended 28 November 2026 by §3.1, which adds direction colour for price moves only), and the rollout is **shared foundation first, then page by page** with a rendered review after each.

- The workspace is the same building as the landing, with brighter reading rooms. Each route opens on the stage with an annotated header (route name, session date, provenance), then hands over to paper for reading-heavy evidence.
- Tables are paper documents: hairline row rules, tabular figures, sign glyphs on every signed value (returns also take §3.1 colour), and an explicit "Unavailable" in place of blanks.
- The "flagged" status is typographic: full-contrast weight plus rule names, with a left rule on the row or reading. It never uses colour.
- Charts follow §6. Lightweight Charts is themed to the palette: an ink line, a hairline grid, and §3.1 direction colours only on candles and volume.
- Navigation matches the landing: wordmark with `✳`, small text links, underline-on-hover, account link at the right. There is no boxed white header bar.

## 10. Prohibited

Generic SaaS feature grids, rounded cards and badges, gradients, glows, glass, 3D objects or abstract sculptures, generated or arbitrary background shapes, floating dashboard mock-ups, oversized scatterplots, single italic accent words, coloured status chips, red/green as the only carrier of sign, and red/green on anything other than price direction (§3.1).

### Screener threshold exploration

Retain the population Census and use one shared contextual dot plot inside the condition editor. Neutral filled/hollow marks distinguish all-condition qualification without treating higher volatility or volume as better. A dashed threshold and precise input accompany the supplementary slider. Label draft versus applied counts explicitly, retain actual values in an accessible table, and keep independent coverage evidence behind a disclosure.

### Watchlist monitoring

Keep the archive opening and saved-security roster. Dated security-transition counts are typographic filter buttons with a visible selected rule. Use one contained table for the selected list, with precise metrics and expandable comparison evidence. Compact, neutral recent-close lines use the shared 20-session window, explicit gaps and independent scales. Management remains in secondary disclosures; dark-stage selectors and keyboard focus must retain paper-colored contrast.

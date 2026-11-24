# QuantSignal Product Vision

## Product Name

**QuantSignal**

### Descriptor

**Quantitative Market Activity Monitor**

## Product Thesis

QuantSignal should answer a more useful question than:

> "What is the current price of this stock?"

The application should answer:

> **What market activity deserves my attention, why is it unusual, and how does it compare with this security's own history?**

QuantSignal is a market-monitoring and exploratory analytics product, not merely a stock-price dashboard.

## Core Product Loop

```text
DISCOVER
   ↓
Unusual Activity / Screener

UNDERSTAND
   ↓
Stock Metrics + Quantitative Context

TRACK
   ↓
Smart Watchlists

VALIDATE
   ↓
Historical Context
```

Everything important in the product should strengthen this loop.

## What Makes QuantSignal Different

A generic stock tracker usually does this:

```text
Market data
   ↓
Display prices/charts
   ↓
Maybe summarize news with AI
```

QuantSignal should do this:

```text
Raw market data
      ↓
Store + normalize
      ↓
Calculate quantitative features
      ↓
Build historical baselines
      ↓
Detect unusual conditions
      ↓
Surface activity
      ↓
Compare against historical behavior
```

The same quantitative analytics layer should power:

- stock detail pages,
- unusual-activity discovery,
- smart watchlists,
- the screener,
- historical event exploration,
- later alerts,
- later comparison tools.

## User Goals

### Discover
- Which securities are behaving unusually today?
- Which securities satisfy conditions I care about?

### Understand
- Was the price move large relative to this stock's own history?
- Is volume unusually elevated?
- What is the current trend?
- How volatile has the stock been recently?

### Track
- Which stocks on my watchlists deserve attention?
- Can I sort monitored names by activity, momentum, or volatility?

### Validate
- Has this type of activity happened before?
- How frequently?
- What happened in the following sessions?

## Initial Product Areas

### Market / Unusual Activity

The homepage should prioritize securities that deserve attention.

```text
NVDA
+5.3%

Relative Volume      2.4x
Return Z-Score       2.8
Volume Z-Score       3.1
20D Momentum        +14.2%
Volatility           Elevated
```

### Stock Detail Page

A stock page should answer:

1. What happened?
2. How unusual is it?
3. What is the trend?
4. How volatile is it?
5. Has something similar happened before?

Initial sections:

- price / daily move,
- historical price chart,
- 1D / 5D / 20D returns,
- SMA20 / SMA50,
- relative volume,
- realized volatility,
- return z-score,
- volume z-score,
- historical context.

### Smart Watchlists

Watchlists should become monitoring dashboards rather than simple symbol lists.

```text
Ticker | Price | 1D | 20D | RelVol | Volatility
```

Useful behavior:

- sorting,
- anomaly badges,
- multiple watchlists if easy,
- optional notes,
- direct links to stock analysis.

### Screener

Initial filters may include:

- 1D return,
- 20D return,
- relative volume,
- return z-score,
- volume z-score,
- realized volatility,
- price above SMA20,
- price above SMA50.

Filter state should preferably be represented in the URL.

### Historical Signal Explorer

Core question:

> **When has this security behaved similarly before?**

Users should be able to inspect comparable historical days based on:

- large return z-score,
- elevated relative volume,
- elevated volume z-score,
- unusual volatility.

Later summarize forward outcomes such as:

- average next-day return,
- average 5-day return,
- percentage positive after N sessions.

These are exploratory statistics, not predictions or guarantees.

## Real-World Positioning

The underlying concepts are real.

QuantSignal V1 intentionally uses obtainable OHLCV-style data rather than pretending to provide institutional order-flow intelligence.

Avoid unsupported claims such as:

- "institutional buying detected,"
- "whale activity confirmed,"
- "guaranteed bullish signal."

Prefer precise labels such as:

- High Relative Volume
- Large Price Move
- Elevated Volatility
- Strong 20D Momentum
- Price Above SMA20
- Market Activity Anomaly

## V1 Scope

A strong V1 should allow a user to:

1. Create/sign into an account.
2. Search for a security.
3. Open a stock detail page.
4. View historical pricing.
5. View core quantitative metrics.
6. See whether current activity is unusual relative to history.
7. Add securities to a watchlist.
8. Sort monitored names using quantitative metrics.
9. Discover unusual securities from the market dashboard.
10. Screen securities using the same metric engine.
11. Compare current activity with similar historical events.
12. Use the deployed product without local setup.

Once these work well, V1 is complete.

## Good Quick Additions

- table sorting,
- metric tooltips,
- watchlist notes,
- multiple watchlists,
- 1D / 5D / 20D display toggles,
- above/below SMA labels,
- anomaly badges,
- URL-backed screener filters,
- recent searches,
- CSV export,
- polished loading/empty/error states,
- responsive tables,
- "Why was this flagged?" details.

## Explicitly Out of Scope for V1

- brokerage integrations,
- trade execution,
- social feeds,
- chat rooms,
- crypto expansion,
- options-flow analytics,
- tick-level streaming,
- institutional order-book analysis,
- tax accounting,
- ML stock-price predictions,
- AI-generated buy/sell recommendations,
- complex portfolio accounting,
- large-scale news infrastructure,
- full backtesting engine.

## Future Direction

### V2
- custom quantitative alerts,
- saved screener configurations,
- correlation/comparison explorer.

### V3
Choose one deeper capability, such as:
- backtesting,
- portfolio/risk analytics,
- richer event studies.

The project should evolve **deeper before broader**.

## Decision Rule

Before adding a major feature:

1. Does it improve **Discover**, **Understand**, **Track**, or **Validate**?
2. Does it reuse the existing quantitative/data system?
3. Does it fit the current release?
4. Can it be implemented fully rather than half-built?

If not, defer it.

## Implemented Market experience and V1 release scope

Market combines anomaly-qualified results with descriptive rankings of existing daily returns, relative volume, annualized realized volatility, and 20-session momentum. A ranking is not an anomaly signal. Comparisons use the newest available common session represented in the report; older-session securities and missing values are omitted from those rankings, with coverage and dates shown. This is a tracked-universe view, not a whole-market scan.

Stock analysis follows quote/session → compact activity explanation → historical chart → performance, trend, volume and volatility → expandable calculation/rule evidence. The existing 1M/3M/1Y chart is retained. The chart range does not alter metric calculations.

The original 12-stock bootstrap universe has expanded to 50 curated US common stocks across 11 sectors. Local/private provider validation and ingestion are complete; full-universe incremental timing and authenticated manual checks remain pending. Daily data is explicitly delayed/EOD. Production scheduling and public data rights remain release gates. Historical similar-event exploration remains outside this implementation; Validate currently means transparent historical baselines rather than a complete event-research workflow.

## Analytical workspace UI

The product UI uses a compact navigation shell and a wide, restrained light
workspace. Market prioritizes tracked-universe session breadth and actual anomaly
highlights, followed by descriptive leaders. Breadth counts only finite returns
on the newest analysis session; missing and older-session rows stay separate.
Anomaly labels always come from the engine. Price previews are explicitly labeled
as independent-scale, one-month context rather than relative risk comparisons.

Stock analysis presents identity/quote, activity reasons, the existing price
chart, performance, activity and trend, visible flag evidence, then expandable
calculation details. The chart supports 1M/3M/6M/1Y and actual-session inspection.
Screener conditions and applied URL filters form a research workspace; watchlists
show engine activity labels alongside sortable metrics. None of these visual
changes adds predictive signals or the Historical Signal Explorer.

### Analytical visual identity

The workspace extends the approved Field Notes landing identity: warm ivory surfaces, sage panels, forest emphasis and terracotta evidence accents. DM Sans interface text, Geist headings, selective serif accents and compact square controls create a shared visual language. Desktop layouts use the available width with bounded reading columns. Market combines a session/breadth strip, selected outliers, a comparative activity table and session leaders. Stock analysis pairs a bounded interactive history chart with existing rule evidence, followed by aligned performance, trend and activity context. Screener controls collapse after applying filters; monitoring tables retain useful columns through contained scrolling. Source and calculation details remain available in secondary disclosures. Latest stored session is not a claim of live data or an exchange-calendar freshness guarantee.

### Expressive landing page

The public `/` entry combines the selected Field Notes opening and volume
instrument with the activity-map study. Warm ivory, forest green, and muted
terracotta connect the sections. A simple temporary wordmark, custom line arrows, DM Sans interface typography,
Geist headings, and serif headline accents form the landing identity. Readable
control sizes, compact rectangular buttons, and content-led card spacing unify the interface.
Metric rows, inset controls, and closely grouped explanations anchor supporting text;
explanation cards avoid reserved empty height and bottom-pushed actions. The page focuses on the
opening and two interactive demonstrations, without additional promotional panels.
The opening explicitly describes quantitative market activity monitoring and
links directly to the market workspace, while a second path teaches the method.

The relative-volume walkthrough uses synthetic observations and the shared metric
engine. Three explanation steps highlight the baseline, calculation, and limits
of interpretation. The activity map is an explicitly synthetic teaching example,
with labeled axes, selectable securities, a table alternative, and interactive
plain-language/calculation views. It is not a new production market-map feature.
Links from demonstrations open separately sourced stock data in the workspace.

The working Market dashboard remains at `/market`; Screener, stock analysis, and
Watchlists retain their existing routes and now share the landing visual language. Historical context
means existing baselines and price history, not the future similar-event explorer.
Motion can be paused and respects reduced-motion preferences. The original and
hybrid design boards remain available as separate visual references.

### Daily Market workspace

Market opens with a dated Market Brief and up to three transparent, prioritized
session changes. Before/after values, price previews and baseline-marked volume
bars support interpretation. Complete comparisons and education remain expandable.
A secondary Market Pulse and horizontal session leaders precede the full-width
unusual-activity table, initially showing ten rows with an explicit view-all action.
Rankings alone never imply anomaly qualification. Freshness stays beside briefing
dates, and stored EOD sessions are never automatically described as today's market.

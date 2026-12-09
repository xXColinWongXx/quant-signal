# QuantSignal Quantitative Metrics

## Purpose

This document defines the initial quantitative calculations used by QuantSignal.

If a formula, lookback window, or interpretation changes, update this document alongside implementation and tests.

## General Conventions

- Prices should use adjusted closing prices when reliable adjusted data is available.
- Returns use decimal representation internally (`0.05` = `5%`).
- Display formatting may convert decimals to percentages.
- Trading-day windows refer to observations, not calendar days.
- Missing/insufficient history must be handled explicitly.
- No calculation may use future information relative to the evaluation date.

## 1. One-Day Return

```text
return_1d(t) = close(t) / close(t-1) - 1
```

## 2. Five-Day Return

```text
return_5d(t) = close(t) / close(t-5) - 1
```

## 3. Twenty-Day Return

```text
return_20d(t) = close(t) / close(t-20) - 1
```

Used as an initial transparent momentum measure.

## 4. SMA20

```text
SMA20(t) =
mean(close values for the most recent 20 observations including t)
```

## 5. SMA50

```text
SMA50(t) =
mean(close values for the most recent 50 observations including t)
```

Useful conditions:

```text
price > SMA20
price > SMA50
SMA20 > SMA50
price > SMA20 > SMA50
```

## 6. Relative Volume

Initial definition:

```text
relative_volume(t) =
volume(t) / mean(volume(t-20 ... t-1))
```

The baseline should represent prior normal behavior rather than including the current observation when measuring current abnormality.

## 7. Realized Volatility

```text
volatility_20d =
std(daily_returns over lookback) × sqrt(252)
```

Initial lookback:

```text
20 trading sessions
```

Implementation convention (confirmed for Phase 3):

- Use the **20 simple daily returns ending at t**, from r(t-19) through r(t).
- Each daily return is close(i) / close(i-1) - 1, not a log return.
- This requires **21 closing observations**, close(t-20) through close(t).
- Use **sample standard deviation**: subtract the mean of the 20 returns,
  sum squared deviations, divide by **19**, then take the square root.
- Multiply by sqrt(252). The result is a decimal internally, formatted as an
  annualized percentage for display.
- A constant return series has zero volatility; zero is a valid result.

Tests distinguish sample from population standard deviation and verify inclusion
of the return at t. Scaling before squaring may be used to avoid intermediate
numeric overflow without changing the formula.

## 8. Return Z-Score

```text
return_zscore(t) =
(return_1d(t) - mean(historical_daily_returns))
------------------------------------------------
std(historical_daily_returns)
```

The baseline must use observations prior to the event being evaluated.

Default baseline: **60 prior simple daily returns**, r(t−60) through r(t−1).
Use sample standard deviation (divisor 59). Compare r(t) against this baseline.
Requires **62 closing observations**, from close(t−61) through close(t).
The baseline window is configurable, with a minimum of two prior returns.

## 9. Volume Z-Score

```text
volume_zscore(t) =
(volume(t) - mean(historical_volume))
--------------------------------------
std(historical_volume)
```

Default baseline: **20 prior session volumes**, volume(t−20) through volume(t−1).
Use sample standard deviation (divisor 19). Requires **21 volume observations**
including volume(t). The baseline window is configurable, with a minimum of two.

## 10. Percentiles

Possible UI:

```text
Volume:      97th percentile
Daily move:  95th percentile
Volatility:  82nd percentile
```

Use a clearly specified historical lookback. The initial helper uses midpoint rank:

```text
percentile = 100 × (count(prior < current) + 0.5 × count(prior = current)) / N
```

Results use a **0–100** scale. Exact numerical ties receive midpoint rank;
identical current and baseline values rank at 50. Values below/above every prior
value rank at 0/100. Require at least two finite prior values.

The initial integration compares current 20-day realized volatility against
**60 prior rolling 20-day volatility values**, ending at t−60 through t−1.
Each value reuses the existing sample-standard-deviation volatility calculation
and uses only closes available on its own evaluation date. Requires **81 closes**,
from t−80 through t. Rolling windows overlap; these are descriptive ranks, not
independent observations or calibrated probabilities.

## 11. Momentum Context

V1 should avoid an arbitrary composite momentum score.

Prefer:

```text
20D Return
Price > SMA20?
Price > SMA50?
SMA20 > SMA50?
```

## Initial Anomaly Conditions

Candidate rules:

```text
abs(return_zscore) >= 2
volume_zscore >= 2
relative_volume >= 2
volatility_percentile >= 80
```

Treat these as configurable product rules, not universal laws.

Potential labels:

- Large Price Move
- High Relative Volume
- Elevated Volume
- Elevated Volatility
- Strong 20D Momentum
- Significant Market Activity

## Historical Event Matching

Initial matching can use direct thresholds:

```text
abs(return_zscore) >= 2
AND
volume_zscore >= 2
```

or user-defined filters such as:

```text
daily return > 5%
relative volume > 2x
```

## Forward Outcome Analysis

Possible fields:

```text
next_session_return
forward_5d_return
forward_20d_return
```

Aggregate outputs:

- mean,
- median,
- percentage positive,
- sample size.

Rules:

- forward outcomes must never feed the original event signal,
- avoid look-ahead leakage,
- always display sample size,
- do not describe historical averages as guaranteed future results.

## Point-in-Time Evaluation (historical sessions)

A historical Market or Stock Detail view evaluates every formula above as of the
selected stored session `t`: observations dated after `t` are removed before any
calculation, and the same lookbacks, thresholds and units apply. Baselines keep
their full prior depth. A security without an observation on `t` is unavailable
for that session's breadth, rankings, activity map and Brief comparison; it is
never treated as normal or cleared. The Brief compares `t` with the latest stored
date before it. Historical forward outcomes on a historical page use only
sessions stored through `t`. The current universe, current anomaly configuration
and current split-adjusted history are applied to past sessions (survivorship and
adjustment limits).

## Missing-History Rules

Return an explicit unavailable/null result when history is insufficient.

Examples:

- no SMA50 without enough observations,
- no relative volume without baseline history,
- no z-score when variance is zero,
- no forward outcome when future data does not exist.

Never invent or pad observations.

## Numerical Safety

Handle:

- zero standard deviation,
- null values,
- duplicate dates,
- non-trading dates,
- unsorted observations,
- provider gaps,
- divide-by-zero cases.

Metric functions should have deterministic unit tests.

## Display Guidance

Internal:

```text
0.052
```

UI:

```text
+5.2%
```

Internal relative volume:

```text
2.34
```

UI:

```text
2.34x
```

Z-score:

```text
2.84
```

UI:

```text
2.84σ
```

Round only for presentation, not before calculations.


## Phase 3 Implementation Contract

Pure functions live in `src/lib/metrics/`. They have no React, database, network,
or market-provider dependencies. `calculateMetrics(history, asOf)` assembles the
seven initial metrics. Individual functions can also be called independently.
Observations contain an ISO `YYYY-MM-DD` date, a close (possibly null), and an
optional volume (possibly null). `asOf` identifies the exact evaluation session.
Results are `{ value: number, reason: null }` or an explicit
`{ value: null, reason: ... }`. Returns/volatility are decimals; SMA values retain
the close-price units; relative volume is a dimensionless ratio.

### History and data-quality conventions

- Sort a copy chronologically, never the caller's array. Exclude validly dated
  observations after `asOf` before selecting windows or detecting duplicates.
- Reject malformed/impossible dates with `invalid_date`. Their position in time
  cannot be established safely. Reject duplicate dates anywhere in the eligible
  history with `duplicate_date`, even when the duplicate values match.
- Require an observation exactly on `asOf`; do not silently substitute a prior
  date. Empty eligible history returns `insufficient_history`; a missing exact
  evaluation observation returns `missing_evaluation_date`.
- Returns require N+1 observations. SMA requires N. Relative volume and 20-return
  volatility each require 21. Insufficient counts return `insufficient_history`.
- Validate all observations in the required window, including intermediate
  closes for multi-session returns. Do not drop invalid rows and extend the
  window backward to compensate. Missing closes return `missing_close`; zero,
  negative, NaN, or infinite closes return `invalid_close`.
- Volume calculations ignore close validity, and price calculations ignore volume
  validity. Missing volume returns `missing_volume`; negative/non-finite volume
  returns `invalid_volume`. Zero is a valid volume and stays in the baseline.
  A zero baseline mean returns `zero_volume_baseline`; zero current volume over
  a positive baseline produces a valid 0x ratio.
- Invalid price/volume values outside the selected window do not affect a metric.
  A result that cannot be represented as a finite number returns
  `non_finite_result`. No unavailable metric is presented as zero.
- No exchange calendar is inferred. Windows count supplied observations. Dates
  may span weekends/holidays/gaps; no missing rows are invented. A future provider
  adapter is responsible for supplying completed trading-session observations and
  identifying omitted sessions. A known missing session can be represented by a
  null-valued observation so affected metrics become unavailable. An omitted row
  alone cannot be distinguished from a market closure by this engine.
- Callers must provide one consistent price basis and volume unit across the
  entire window. Prefer reliable adjusted closes at the provider boundary. Do
  not mix adjusted and unadjusted closes or invent corporate-action adjustments.

### Current stock-page source

The service reads normalized, persisted Twelve Data daily observations. Initial
backfill retains approximately five years where available. The selected adjustment
mode is `splits`; returns are price returns, not dividend-reinvested total returns.
Volume is provider-reported daily shares; no synthetic volume or corporate-action
adjustment is invented. Provider volume adjustment semantics must be considered
before interpreting split-spanning volume windows as comparable activity.

Only completed-through dates enter ingestion, and analytics use the latest stored
observation. The chart's 1M/3M/1Y range does not change metric windows. Null closes
and volumes remain in calculation history; charts must not silently filter the
analytic input. Quotes use the same daily price basis/date as metrics. Price
freshness is displayed independently from successful formula evaluation.



## Phase 5 Anomaly Contract

`src/lib/anomalies/` exposes deterministic, provider-neutral baseline helpers,
z-scores, percentile ranks, classification, and `calculateAnomalies(history, asOf,
overrides?)`. The engine reuses the metric/history functions and shared sample
deviation rather than adding provider or database dependencies.

User-approved initial rules (all inclusive):

| Rule | Condition | Default prior baseline |
| --- | --- | --- |
| Large Price Move | abs(return z-score) >= 2 | 60 daily returns |
| Elevated Volume | volume z-score >= 2 | 20 volumes |
| High Relative Volume | relative volume >= 2 | Existing fixed 20-volume mean |
| Elevated Volatility | volatility percentile >= 80 | 60 rolling volatility values |

Thresholds and normalization lookbacks are explicit configuration. Relative volume
retains its existing 20-session definition independently of the volume z-score
lookback. Defaults are adjustable product rules, not universal laws or calibrated
significance tests. Strong Momentum is deferred pending a defined threshold.

- Baselines exclude the evaluation session. Current rolling volatility may share
  older observations with prior rolling windows; no prior value includes t.
- Full windows are required. Do not shorten, pad, or skip invalid observations.
  Existing date, duplicate, missing-value, and finite-result policies still apply.
- Zero baseline standard deviation returns `zero_standard_deviation`, including
  when the current value equals the mean. Never substitute zero or infinity.
  Constant-series percentile ranks remain valid; all ties rank at 50.
- Volume validity is independent of closes; genuine zero volume is valid, but
  relative volume is unavailable if its baseline mean is zero.
- Each rule reports triggered, not_triggered, or unavailable, with its signed
  observed value, inclusive threshold, absolute-value comparison flag, units,
  baseline description, and unavailable reason where applicable.
- Snapshot status is flagged if any rule triggers, not_flagged only if all four
  were evaluated and none triggered, incomplete if only some were evaluated and
  none triggered, and unavailable if none could be evaluated. Triggered reasons
  and evaluated-rule count preserve incomplete coverage even when flagged.
- No aggregate numeric signal score, predictions, or trading recommendations.
  Comparisons use full precision; rounding happens only for presentation.

Anomaly calculations consume the same persisted daily observations as stock metrics.
Volume rules can evaluate when the required daily volumes are present and valid.
Insufficient history and zero standard deviation remain unavailable; no values or
flags are fabricated to populate discovery. Synthetic histories remain test fixtures.


## Screener comparison conventions

The screener compares existing metric snapshots without changing their formulas.
`return1d`, `return20d`, and `volatility` URL/form thresholds are percentage points
(10 means 10%, converted to 0.10 before comparing). `volatility` uses the existing
20-session annualized realized volatility. `relVolume` is a ratio.
`returnZScore` and `volumeZScore` remain signed, unlike discovery ranking by
absolute return z-score. Numeric operators are `gte` (default), `gt`, `lte`, `lt`,
specified with the matching `Op` parameter, e.g. `return20dOp=gt`.

`aboveSma20=true` and `aboveSma50=true` require price strictly above the SMA;
`false` means at or below, including equality. Price and metric dates must match.
Missing prices or averages cannot pass either condition. Blank controls are
inactive, all active conditions combine with AND, and comparisons use unrounded
values. Sorting uses signed raw values, unavailable values last in either
direction, and alphabetical symbol ties. No anomaly flag or composite score is
required for screener inclusion.


## Historical Signal Explorer matching (V1)

For the selected analysis session, default to the first triggered anomaly rule in the
engine's declared order: Large Price Move, Elevated Volume, High Relative Volume,
Elevated Volatility. Users may select another rule that actually triggered on the
analysis date; no custom or non-triggered conditions are offered. Require historical triggering of that selected rule and the
same sign (positive, zero, negative) of 20-session return. For Large Price Move,
also require the same return-z-score sign; that sign is not price direction.
Other reasons need not match. No distance score, numerical proximity band or
adaptive widening is applied. Non-anomalous current states are not searched.
Missing selected-rule or momentum evidence excludes a candidate explicitly.

Historical reconstruction reuses shared rolling metrics and the current anomaly
configuration. Each state ends on its evaluation date; cached prior return,
volume and volatility readings supply baselines without recalculating every
rolling volatility window. Matching never reads forward outcomes.

After qualification, 1/5/20-session close-to-close returns use complete valid
stored observation windows. Only outcomes ending on or before the current as-of
date are visible. The current event is excluded. Each horizon independently
reports available count, strictly positive count, median, arithmetic mean, minimum
and maximum. Zero returns are available but not positive. No missing values are
filled. Median is the middle observation, or mean of the central pair.

Matches remain separate even when adjacent, so outcomes can overlap and are not
independent samples. Fewer than five matches receive a limited-context notice;
this is a presentation caution, not a statistical sufficiency guarantee. Larger
samples are not automatically reliable. Stored adjusted prices are not a vintage
archive; later provider revisions cannot be undone. Missing exchange sessions
cannot be inferred. Outcomes exclude dividend reinvestment and are not forecasts.

### Historical Context exploration

Condition switching reuses one reconstruction and the same qualification/outcome functions. It does not intersect all triggered rules or widen a condition to obtain matches. The original first-triggered comparison remains the default. Per-horizon unavailable counts equal matched events minus complete valid outcomes. All three summary columns remain visible while the selected horizon drives the empirical ordered-return plot and outcome sorting. Plot extents include all observed outliers and zero; no fitted distribution, statistical confidence or prediction is inferred. Zero outcomes remain available but are not positive. All-unavailable horizons have no plot.

Event inspection shows the original 20-session return, selected-rule evidence and all triggered labels. Opening an event moves the entire Stock Detail cutoff to its date; no subsequent outcome is added to that point-in-time page. The return link restores the original cutoff and comparison. Retrospective condition choice and extreme-outcome sorting can introduce selection bias; counts are descriptive, with overlapping observations retained.

### Screener exploration safeguards

The threshold plot shows actual cross-sectional observations from the entire tracked universe before filtering, in display units. It fits outliers without assuming a normal distribution; constant samples retain precise-input controls. Missing values and failed loads are excluded from the plot and counted separately. Filled points satisfy every draft condition. Independent condition counts overlap and must not be summed. Missing required data takes precedence over a nonmatching threshold in the combined census. Historical screens require exact-session observations and use only data through that session. Presets populate ordinary filters using the configured relative-volume/return-deviation thresholds or explicit positive momentum conditions; they do not define strategies or alter analytics.

### Watchlist session monitoring

Watchlists reuse Market Brief security-level transitions: new, persistent, cleared, normal and unavailable. Both exact sessions and all anomaly rules must be evaluable before classifying a transition. Added/removed reasons are separate from the security-level category; persistent activity need not have identical reasons. The two comparison dates are the latest eligible shared stored market sessions, not per-security dates or calendar-day subtraction. A missing current/prior observation or incomplete rule set stays unavailable. Stale refresh status is separate from comparison classification and remains visibly dated.

Recent-close previews use the same last 20 eligible stored sessions for all watched stocks and independent price scales. Missing/invalid closes break the line and remain explicit in the dated numeric alternative. These are price observations, not anomaly strips or a historical membership reconstruction. Session links retain current watchlist selection and ordering.

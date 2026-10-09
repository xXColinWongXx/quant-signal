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

Potential initial window:

```text
20 or 60 prior trading sessions
```

Choose one explicitly before final implementation.

## 9. Volume Z-Score

```text
volume_zscore(t) =
(volume(t) - mean(historical_volume))
--------------------------------------
std(historical_volume)
```

Potential initial window:

```text
20 prior trading sessions
```

## 10. Percentiles

Possible UI:

```text
Volume:      97th percentile
Daily move:  95th percentile
Volatility:  82nd percentile
```

Use a clearly specified historical lookback.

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

AAPL/MSFT have 262 synthetic close observations from 2025-10-02 to 2026-10-02.
These are demo weekdays, not an exchange trading calendar. The demo supplies no
volume or adjusted closes. Six price metrics are calculated; relative volume
remains unavailable with an explanation. Other catalog securities have no
history, so their metrics are unavailable. No new API account or environment
variable is required, and these are not actual market metrics.

The server calculates metrics from the full history at its latest observation.
The chart's 1M/3M/1Y display range does not change metric windows or evaluation date.
Round only in the UI. The existing quote helper's percent field is already in
percentage points; it is not input to this engine, whose returns are decimals.

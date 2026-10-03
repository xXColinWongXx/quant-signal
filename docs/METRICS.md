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

Recommended initial convention:

> sample standard deviation

Document the implementation choice in tests.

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

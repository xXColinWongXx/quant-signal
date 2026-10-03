# QuantSignal Architecture

## Purpose

This document describes the intended technical boundaries and data flow for QuantSignal.

It should evolve as implementation becomes concrete.

## High-Level Architecture

```text
                    Next.js Web Application
                             |
                             v
                      Server/API Layer
                             |
               +-------------+-------------+
               |                           |
               v                           v
          PostgreSQL                  Market Data
               |                       Provider
               |
       +-------+--------+
       |                |
       v                v
   Raw Prices      Derived Metrics
       |                |
       +--------+-------+
                |
                v
      Product Features / Queries
```

Scheduled workflow:

```text
Scheduled Job
     |
     v
Fetch Market Data
     |
     v
Normalize + Store Raw Data
     |
     v
Calculate Derived Metrics
     |
     v
Persist / Refresh Signals
```

## Core Architectural Principles

### 1. Provider Abstraction

Do not spread provider-specific API calls throughout frontend components or business logic.

Prefer:

```text
External Market Provider
        ↓
Provider Adapter
        ↓
Internal Market Data Service
        ↓
Database / Application
```

### 2. Frontend Should Prefer Internal Data

Avoid:

```text
React component
    ↓
External market API directly
```

Prefer:

```text
React component
    ↓
Next.js server/API layer
    ↓
database / internal data service
```

### 3. Separate Raw and Derived Data

```text
daily_prices
    ↓
metric calculation
    ↓
stock_metrics
```

Benefits:

- recalculation when formulas change,
- easier debugging,
- reproducible historical analysis,
- cleaner tests.

### 4. Keep Metric Logic Deterministic

Quantitative calculations should live in small, testable functions/modules rather than UI components.

## Recommended Stack Direction

### Application
- Next.js
- React
- TypeScript
- Tailwind CSS

### Persistence
Preferred:
- PostgreSQL
- Drizzle ORM

The project may begin without database integration while the initial UI/tutorial foundation is built.

## Initial Data Model

### users
```text
id
email
name
created_at
```

### stocks
```text
symbol
company_name
sector
industry
```

### daily_prices
```text
symbol
date
open
high
low
close
volume
```

Likely key/index:
```text
(symbol, date)
```

### stock_metrics
```text
symbol
date
return_1d
return_5d
return_20d
sma_20
sma_50
relative_volume
volatility_20d
return_zscore
volume_zscore
```

### watchlists
```text
id
user_id
name
created_at
```

### watchlist_items
```text
watchlist_id
symbol
note
created_at
```

### alerts — V2
```text
id
user_id
symbol
metric
operator
threshold
enabled
created_at
```

## Market Data Strategy

Design goals:

- start with a free/low-cost provider,
- cache aggressively,
- persist historical data,
- avoid unnecessary repeated external calls,
- support delayed/polled updates,
- avoid true tick-level requirements,
- keep provider-specific types behind an adapter.

V1 does not require true real-time streaming.

## Scheduled Work

Potential early options:

- hosting-platform cron,
- GitHub Actions schedule,
- small scheduled worker.

Do not introduce distributed queues/orchestration unless a real requirement appears.

## Authentication

Authentication is useful infrastructure but not a differentiating product feature.

Requirements:

- secure sessions,
- protected user data,
- user-owned watchlists,
- future alert ownership.

## Caching

Prioritize:

1. database persistence,
2. server-level caching,
3. provider-response caching.

Do not add Redis until there is a demonstrated need.

## Error Handling

Expect:

- missing symbols,
- provider rate limits,
- market holidays,
- delayed data,
- partial historical history,
- network failures,
- missing values.

Never fabricate missing values.

## Environment / Secrets

Secrets belong in environment variables.

Examples:

```text
DATABASE_URL
MARKET_DATA_API_KEY
AUTH_SECRET
```

Do not commit credentials or tokens.

## Deployment Philosophy

Keep V1 deployment simple:

```text
GitHub
  ↓
Next.js host
  ↓
Hosted PostgreSQL
  ↓
Scheduled ingestion/calculation
```

Avoid premature:

- Kubernetes,
- multiple microservices,
- dedicated streaming clusters,
- distributed queues,
- service meshes.

## Testing Priorities

Most important deterministic tests:

- returns,
- moving averages,
- relative volume,
- realized volatility,
- z-scores,
- insufficient-history handling,
- screener/query logic.

## Architecture Change Rule

Before adding a new service/dependency, ask:

1. What concrete requirement does it solve?
2. Can the existing stack solve it reasonably?
3. Does it add recurring cost?
4. Does it create vendor lock-in?
5. Can it be replaced later?
6. Is the complexity appropriate now?

Document major architecture changes here.

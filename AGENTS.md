# QuantSignal Agent Instructions

## Project

QuantSignal is a full-stack **Quantitative Market Activity Monitor**.

Its purpose is to help users:

1. **Discover** securities showing unusual market activity.
2. **Understand** why activity was flagged using transparent quantitative metrics.
3. **Track** securities through smart watchlists.
4. **Screen** securities using the same quantitative metrics.
5. **Validate** current conditions against historical behavior.

The core product loop is:

> **Discover → Understand → Track → Validate**

QuantSignal is **not** a brokerage, trade-execution platform, stock-prediction system, social network, or AI stock picker.

## Development Principles

- Prefer a small number of complete, coherent features over many shallow features.
- Reuse the shared quantitative analytics layer across the product.
- Prefer transparent metrics over arbitrary or opaque scores.
- Avoid presenting historical patterns as guaranteed predictions.
- Avoid claims such as "institutional buying detected" unless the underlying data truly supports them.
- Keep V1 focused.
- Avoid unnecessary paid services and vendor lock-in.
- Prefer free/open-source infrastructure when practical.
- Do not expose secrets, credentials, or API keys.
- AI must remain optional; the core application should function without an LLM.
- Avoid premature microservices, streaming infrastructure, queues, or other overengineering.
- Follow existing project conventions before introducing new ones.
- Keep code simple enough to explain in an interview.

## Current Technical Direction

Unless the codebase or a newer architectural decision says otherwise:

- Next.js
- TypeScript
- React
- Tailwind CSS
- PostgreSQL
- Drizzle ORM
- market-data provider behind an internal abstraction/service layer
- scheduled ingestion/metric calculation rather than unnecessary tick-level streaming

## Documentation Map

Read only the documentation relevant to the task.

- `docs/PRODUCT_VISION.md` — product direction, feature scope, UX decisions.
- `docs/ARCHITECTURE.md` — service boundaries, data flow, database direction, infrastructure.
- `docs/METRICS.md` — quantitative formulas, anomaly rules, historical comparisons.
- `docs/ROADMAP.md` — implementation sequence and release scope.
- `docs/plans/active/` — focused plans for substantial features/refactors.

Do **not** read every documentation file for trivial edits. Load only what the task requires.

## Scope Rule

Before adding a major feature, ask:

1. Does it improve **Discover**, **Understand**, **Track**, or **Validate**?
2. Does it reuse the existing data/analytics engine?
3. Is it appropriate for the current roadmap phase?
4. Is the implementation cost proportional to its value?

If not, defer it.

## Quantitative Integrity

- Keep raw market data separate from derived metrics.
- Keep formulas deterministic and testable.
- Handle insufficient lookback history explicitly.
- Avoid look-ahead leakage.
- Document exact lookback/window assumptions.
- Preserve units and percentage conventions consistently.
- Prefer underlying values over unexplained composite scores.

## Git / Change Discipline

- Make focused changes.
- Do not rewrite unrelated files.
- Do not commit secrets or `.env*` files containing credentials.
- Use descriptive commit messages.
- For substantial work, create or update an implementation plan in `docs/plans/active/` when useful.

## Validation

Before considering a coding task complete, run the relevant checks that exist in the repository, typically:

- lint
- typecheck
- tests
- build, when production behavior/configuration is affected

Report any failures you could not resolve.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

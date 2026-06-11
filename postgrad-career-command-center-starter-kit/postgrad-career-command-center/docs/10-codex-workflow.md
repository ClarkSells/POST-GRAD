# 10 — Codex Workflow

## Recommended Codex workflow

### Step 1 — Read and audit

Ask Codex to read the repository and summarize the product without writing code.

### Step 2 — Improve docs

Ask Codex to fill gaps in architecture, schema, UI plan, and phase task lists.

### Step 3 — Create Phase 1 plan

Ask Codex for a precise task list and acceptance criteria.

### Step 4 — Scaffold only Phase 1

Only after the plan is approved, ask Codex to scaffold the app shell.

### Step 5 — Review diff

Review every Codex diff before merging.

### Step 6 — One phase per pull request

Avoid giant all-in-one PRs.

## Prompting rules

Use phrases like:

- "Do not code yet."
- "Preserve the existing architecture."
- "Build only Phase 1."
- "Do not add AI features."
- "Update docs after changes."
- "Explain tradeoffs before implementation."

## What to ask Codex to produce before code

- `TECHNICAL_ARCHITECTURE.md`
- `DATABASE_SCHEMA.md`
- `UI_WIREFRAME_PLAN.md`
- `PHASE_1_TASK_LIST.md`
- `SEED_DATA_PLAN.md`

## Review checklist

Before accepting Codex changes:

- Does it preserve local-first architecture?
- Did it stay in scope?
- Did it add unnecessary auth/cloud/tools?
- Does the app still run?
- Did it update docs?
- Are migrations safe?
- Are names and categories CRE-specific?
- Does it match the design system?

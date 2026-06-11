# CODEX BRIEF — Read First Every Time

You are helping build **PostGradOS**, a local Windows desktop app for Clark Hobbs.

This is not a generic job tracker.

It is a private career command center for a Finance + MIS student targeting post-graduation commercial real estate roles, especially:

- DFW industrial investment sales
- Capital markets
- Debt and structured finance
- Acquisitions
- Asset management
- Development and land
- CRE data, research, and technology

## Primary principle

Do not build a random SaaS-looking job tracker. Build a dense, local-first career operating system that reflects how CRE recruiting actually works: firms, brokers, owners, relationships, follow-ups, applications, market knowledge, proof, and weekly execution.

## Required reading before coding

Before writing or editing application code, read:

1. `PRODUCT_VISION.md`
2. `FEATURE_SPEC.md`
3. `DATA_MODEL.md`
4. `DATABASE_SCHEMA.md`
5. `DESIGN_SYSTEM.md`
6. `TECHNICAL_ARCHITECTURE.md`
7. `BUILD_PHASES.md`
8. `ACCEPTANCE_CRITERIA.md`

## Core app systems

1. **Company Intelligence** — which firms should Clark target?
2. **Application Pipeline** — where is every role in the process?
3. **Networking CRM** — who can help and when should Clark follow up?
4. **Career Proof Bank** — which bullets, projects, wins, and interview stories prove Clark is valuable?
5. **Weekly Execution Dashboard** — what needs to happen this week?

## Priorities

Prioritize:

1. Local-first data
2. Stable SQLite schema
3. Clean dashboard UX
4. Company bank
5. Networking CRM
6. Application pipeline
7. Follow-up system
8. Obsidian/Markdown export
9. Canvas and CSV import
10. AI helper features later, not early

## Avoid

Do not overbuild early.

Avoid:

- Cloud-first architecture
- Login/auth systems in Phase 1
- Scraping job boards in Phase 1
- Auto-applying to jobs
- Generic job search app UI
- Bubbly startup design
- Random AI features before data structure is solid
- Rebuilding the whole app during small feature phases

## Product voice

The app should feel like:

- Bloomberg Terminal meets CRE broker CRM
- Dark, dense, fast, practical
- Green/gold/navy/gray command-center vibe
- Built for execution, not decoration

## App name

Working name: **PostGradOS**

Alternative names:

- Career Command Center
- Offer Pipeline
- Clark Career CRM
- Post-Grad War Room

Use `PostGradOS` unless the user changes it.

## Phase discipline

When asked to build a phase:

1. Re-read the phase scope.
2. Preserve existing structure.
3. Build only what the phase asks for.
4. Add/update tests where realistic.
5. Update docs and README.
6. Summarize changes clearly.

Do not jump ahead into later phases unless explicitly asked.

# PostGradOS — Local Career Command Center

PostGradOS is a local-first Windows desktop app concept for tracking Clark Hobbs' post-graduation commercial real estate job search.

This repository starts as a **planning/spec repository only**. It is meant to be connected to Codex so Codex can read the full project vision, architecture, data model, UI plan, and phase breakdown before writing any application code.

## Product in one sentence

A private career CRM and dashboard for managing target companies, applications, networking contacts, follow-ups, resume bullets, interview stories, weekly goals, and Obsidian exports for a CRE-focused post-grad job search.

## Why this exists

Generic job trackers do not fit Clark's workflow. The target path is commercial real estate, especially DFW industrial investment sales, capital markets, acquisitions, development, and CRE data/technology. This app needs to think like a CRE broker's CRM plus a personal execution dashboard.

## Initial build strategy

This repo is intentionally documentation-first.

Do **not** start by scaffolding Electron, React, or SQLite. First, use this repo as the project brain:

1. Read the planning docs.
2. Audit the product idea.
3. Refine the technical architecture.
4. Confirm the phase-one scope.
5. Only then scaffold code.

## Folder structure

```text
postgrad-career-command-center/
├── README.md
├── CODEX_BRIEF.md
├── PRODUCT_VISION.md
├── FEATURE_SPEC.md
├── DATA_MODEL.md
├── DATABASE_SCHEMA.md
├── DESIGN_SYSTEM.md
├── TECHNICAL_ARCHITECTURE.md
├── BUILD_PHASES.md
├── ROADMAP.md
├── ACCEPTANCE_CRITERIA.md
├── OPEN_QUESTIONS.md
├── docs/
├── data/
├── prompts/
├── canvas/
├── templates/
└── reference/
```

## High-level app modules

1. Mission Control
2. Company Bank
3. Application Pipeline
4. Networking CRM
5. Follow-Up Command Center
6. Resume & Interview Bank
7. Weekly Game Plan
8. Obsidian Export
9. Settings

## Preferred future tech stack

- Electron
- React
- TypeScript
- SQLite
- Drizzle ORM or Prisma
- TailwindCSS
- shadcn/ui
- Recharts
- Local Markdown export
- CSV and `.canvas` import

## How to use with Codex

Start with the prompt in:

```text
prompts/00-read-this-first.md
```

Then move through the prompt files in order. The early prompts explicitly tell Codex **not to code yet**.

## Current status

Phase 0: Planning/spec repo.

No app code should exist yet unless Phase 1 has been explicitly started.

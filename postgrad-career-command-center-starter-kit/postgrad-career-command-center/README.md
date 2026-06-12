# PostGradOS - Local Career Command Center

PostGradOS is a local-first Windows desktop app for tracking Clark Hobbs' post-graduation commercial real estate job search.

This repository started as a planning/spec repository. Phase 1 now adds the first working local desktop shell.

## Product in one sentence

A private career CRM and dashboard for managing target companies, applications, networking contacts, follow-ups, resume bullets, interview stories, weekly goals, and Obsidian exports for a CRE-focused post-grad job search.

## Why this exists

Generic job trackers do not fit Clark's workflow. The target path is commercial real estate, especially DFW industrial investment sales, capital markets, acquisitions, development, and CRE data/technology. This app needs to think like a CRE broker's CRM plus a personal execution dashboard.

## Phase 2+ status

Phase 1 built the local desktop scaffold. Phase 2+ now turns the scaffold into a usable local career CRM:

- Electron desktop shell
- React + TypeScript renderer
- Vite dev/build pipeline
- TailwindCSS configured with a custom dark command-center interface
- Safe Electron preload API
- Local SQLite persistence through `sql.js`
- Curated CRE seed data
- One-time canvas-derived demo target universe baked into seed data; no runtime canvas import feature
- Mission Control dashboard calculated from local companies, contacts, applications, tasks, and relationship gaps
- Company Bank with search, filters, create/edit/delete, linked coverage counts, and detail panel
- Role Targets with editable target lanes, linked companies, quick application/task creation, and dense filters
- Contacts, Applications, Follow-Ups, Resume Bank, Weekly Plan, Exports, and Settings upgraded from placeholders into functional local views
- CRUD flows for companies, contacts, applications, tasks, and interactions through the preload/IPC boundary
- Relationship linking between companies, contacts, applications, tasks, and interactions
- Interaction timelines on detail surfaces
- Overdue highlighting, next-touch visibility, priority/status/warmth badges, and dashboard intelligence
- Focused business-rule tests for command queue ordering and due-date logic

Still out of scope for this phase:

- CSV import
- Obsidian `.canvas` import
- Full Obsidian Markdown export writes
- AI features
- Auth, cloud sync, scraping, or auto-apply workflows

## Local setup

Run commands from this folder:

```powershell
cd "C:\Users\Intern Strive\Downloads\Code\POST-GRAD\POST-GRAD\postgrad-career-command-center-starter-kit\postgrad-career-command-center"
npm.cmd install
npm.cmd run dev
```

Useful checks:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run smoke:electron
npm.cmd run smoke:window
npm.cmd run acceptance
npm.cmd audit
```

The local SQLite file is created under Electron's app data folder. The app shows the resolved database path in Mission Control.

## Folder structure

```text
postgrad-career-command-center/
|-- app/
|   |-- electron/
|   |   |-- main.ts
|   |   |-- preload.cjs
|   |   `-- services/
|-- src/
|   |-- App.tsx
|   |-- main.tsx
|   |-- lib/
|   `-- styles.css
|-- scripts/
|-- docs/
|-- data/
|-- prompts/
|-- canvas/
|-- templates/
|-- reference/
|-- package.json
|-- vite.config.ts
|-- tsconfig.json
`-- tsconfig.electron.json
```

## High-level app modules

1. Mission Control
2. Company Bank
3. Role Targets
4. Application Pipeline
5. Networking CRM
6. Follow-Up Command Center
7. Resume & Interview Bank
8. Weekly Game Plan
9. Obsidian Export
10. Settings

## Current tech stack

- Electron
- React
- TypeScript
- SQLite via `sql.js`
- TailwindCSS
- Vite
- Vitest

## How to use the planning docs

Start with the prompt in:

```text
prompts/00-read-this-first.md
```

Then move through the prompt files in order. Phase 1 implementation has started, so future work should preserve the app shell and build one phase at a time.

## Current status

Phase 2+: Local CRM implementation in progress and validated through build, unit tests, Electron smoke, window smoke, acceptance smoke, and npm audit.

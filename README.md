# PostGradOS

PostGradOS is a local-first Electron desktop CRM for managing a CRE-focused post-graduation job search.

The app now lives at the repository root. Run all npm commands from this folder.

## Current Status

PostGradOS is a working Phase 2+ local app with:

- Electron desktop shell
- React + TypeScript renderer
- Vite build pipeline
- TailwindCSS styling
- Secure preload API exposed as `window.postgrad`
- Local SQLite persistence through `sql.js`
- Curated company bank and role target seed data
- Mission Control dashboard
- Company Bank
- Role Targets
- Applications
- Contacts
- Follow-Ups
- Resume and Interview page
- Weekly Plan
- Export Preview
- Settings
- Unit, smoke, and acceptance checks

Default app state:

- Company Bank is seeded
- Role Targets are seeded
- Contacts start empty
- Applications start empty
- Tasks and follow-ups start empty
- Interactions start empty
- Resume versions and interview stories start empty
- Demo activity data is not loaded by default

Still intentionally out of scope:

- CSV import
- Obsidian Markdown export writes
- Backup and restore automation
- AI helper features
- Auth, cloud sync, scraping, auto-apply, or hosted services

## Local Setup

```powershell
npm.cmd install
npm.cmd run dev
```

Useful checks:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run acceptance
```

Additional Electron smoke checks:

```powershell
npm.cmd run smoke:electron
npm.cmd run smoke:window
```

The local SQLite file is created under Electron app data. The runtime database path is visible in Mission Control and Settings.

## Fresh Start Reset

If an older local database still contains fake demo activity, use one of these reset paths:

```powershell
npm.cmd run reset:fresh
```

Or open Settings and use `Reset to Fresh Start`.

Both reset paths keep the seeded company bank and seeded role targets, then clear contacts, applications, tasks, interactions, resume versions, interview stories, and weekly plan records. `Clear All User Activity` in Settings performs the same activity cleanup without touching companies or role targets.

## Repository Structure

```text
app/
  electron/
    main.ts
    preload.cjs
    services/
      database.ts
      seedTargets.ts
    types/
      sqljs.d.ts
src/
  app/
  components/
  features/
  hooks/
  lib/
  types/
scripts/
data/
docs/
  current/
  developer/
archive/
  legacy-docs/
canvas/
prompts/
templates/
reference/
```

## Docs

- Current product state: `docs/current/PRODUCT_STATUS.md`
- Roadmap: `docs/current/ROADMAP.md`
- Architecture: `docs/current/ARCHITECTURE.md`
- Data model: `docs/current/DATA_MODEL.md`
- Database schema: `docs/current/DATABASE_SCHEMA.md`
- Acceptance criteria: `docs/current/ACCEPTANCE_CRITERIA.md`
- Next build prompt: `prompts/CODEX_NEXT_BUILD_PROMPT.md`

Historical planning files and old prompts are preserved under `archive/legacy-docs/`.

## Development Rules

- Keep the app local-first.
- Preserve the Electron preload/IPC boundary.
- Do not add AI features before import/export/backup are stable.
- Do not add CSV import or Obsidian export until those phases are explicitly started.
- Keep root npm scripts working from the repo root.
- Run typecheck, tests, build, and acceptance before claiming work is done.

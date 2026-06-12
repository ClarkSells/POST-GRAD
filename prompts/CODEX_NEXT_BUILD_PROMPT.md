# Codex Next Build Prompt

You are working in `ClarkSells/POST-GRAD`.

The app root is the repository root. Do not use the old nested path.

## Current App Status

PostGradOS is a working Phase 2+ Electron + React + TypeScript local CRM with sql.js SQLite persistence, seed data, CRUD, Mission Control, Company Bank, Role Targets, Applications, Contacts, Follow-Ups, Resume/Interview, Weekly Plan, Settings, Export Preview, and smoke/acceptance tests.

## Folder Structure

- `app/electron/` contains Electron main, preload, database service, and seed data.
- `src/app/` contains top-level app orchestration, navigation, modal types, and search helpers.
- `src/components/` contains shared UI controls.
- `src/features/` contains page and workflow components.
- `src/lib/` contains pure rules, date helpers, formatting helpers, and lookup helpers.
- `src/types/` contains shared TypeScript types.
- `docs/current/` contains current source-of-truth docs.
- `archive/legacy-docs/` contains historical planning docs and old prompts.

## Hard Rules

- Keep the repo root as the app root.
- Keep the app local-first.
- Preserve the Electron preload/IPC security boundary.
- Preserve current seed data.
- Do not add AI before import/export/backup are stable.
- Do not add CSV import until that phase is explicitly requested.
- Do not add Obsidian export until that phase is explicitly requested.
- Do not add cloud sync, auth, scraping, auto-apply, or hosted services.
- Do not rewrite the app from scratch.

## Required Checks

Run these before claiming the work is done:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run acceptance
```

If dependencies changed, run:

```powershell
npm.cmd install
```

Use optional Electron smoke checks when the change affects runtime loading:

```powershell
npm.cmd run smoke:electron
npm.cmd run smoke:window
```

## Next Product Priority

1. Finish cleanup/refactor.
2. Build CSV import.
3. Build Obsidian Markdown export.
4. Add backup/restore.
5. Package Windows app.
6. Add AI helper features only after the local-first core is stable.

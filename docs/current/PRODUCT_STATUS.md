# Product Status

## Current App Status

PostGradOS is a working Phase 2+ Electron + React + TypeScript local CRM with sql.js SQLite persistence. The app now runs from the repository root.

## What Works Now

- Mission Control dashboard
- Company Bank CRUD
- Role Targets CRUD
- Applications CRUD
- Contacts CRUD
- Follow-Ups CRUD
- Interactions and relationship timelines
- Resume and Interview proof-bank display
- Weekly Plan display
- Settings persistence
- Export Preview screen
- Curated company bank and role target seed data
- Browser preview fallback during Vite dev
- Secure Electron preload/IPC boundary
- Typecheck, Vitest, build, Electron smoke, window smoke, and acceptance scripts

## Current Default App State

- Company Bank is seeded.
- Role Targets are seeded.
- User activity starts empty.
- Contacts, applications, tasks, and interactions are user-created only.
- Resume versions and interview stories start empty.
- Demo activity data is not loaded by default.

## Prototype Quality Areas

- Export Preview is display-only and does not write Markdown files.
- Resume and interview pages are empty starter surfaces until the user adds records.
- Settings capture future export/backup paths, but backup/restore automation is not implemented.
- `app/electron/services/database.ts` remains large and should be split carefully later.

## Intentionally Out Of Scope

- CSV import
- Obsidian Markdown export writes
- AI helper features
- Cloud sync
- Auth
- Scraping
- Auto-apply workflows
- Paid-platform connectors

## Next Recommended Build Phase

Finish validation on the cleanup branch, then build CSV import with staged review and duplicate detection before any Obsidian export or AI work.

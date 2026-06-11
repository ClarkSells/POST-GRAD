# Technical Architecture

## Recommended stack

```text
Desktop shell: Electron
Frontend: React + TypeScript
Database: SQLite
ORM: Drizzle ORM preferred, Prisma acceptable
Styling: TailwindCSS
UI components: shadcn/ui or custom equivalents
Charts: Recharts
File export: Node fs APIs through Electron main/preload bridge
Import: CSV parser + .canvas JSON parser
Testing: Vitest for frontend/domain logic; Playwright later for smoke tests
Packaging: electron-builder or electron-forge
```

## Why local-first

This app is for private career tracking. It will contain contacts, notes, follow-ups, application status, and career strategy. It should not require a cloud backend in early phases.

Benefits:

- Private by default
- Fast
- No subscription/backend needed
- Easy backup
- Easy Obsidian export
- Works offline

## Process architecture

Electron has two sides:

1. **Main process**
   - Owns app lifecycle
   - Owns file system access
   - Owns SQLite connection or safe data layer
   - Handles import/export

2. **Renderer process**
   - React UI
   - Calls safe IPC methods
   - Never directly accesses arbitrary filesystem paths

3. **Preload script**
   - Exposes safe APIs to renderer
   - Example: `window.postgrad.companies.list()`

## Suggested app folder structure after Phase 1 starts

```text
app/
├── electron/
│   ├── main.ts
│   ├── preload.ts
│   └── ipc/
│       ├── companies.ipc.ts
│       ├── contacts.ipc.ts
│       ├── applications.ipc.ts
│       └── exports.ipc.ts
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── routes/
│   ├── pages/
│   │   ├── MissionControl.tsx
│   │   ├── Companies.tsx
│   │   ├── Applications.tsx
│   │   ├── Contacts.tsx
│   │   ├── FollowUps.tsx
│   │   ├── ResumeBank.tsx
│   │   ├── WeeklyPlan.tsx
│   │   ├── Exports.tsx
│   │   └── Settings.tsx
│   ├── components/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── tables/
│   │   ├── forms/
│   │   ├── badges/
│   │   └── kanban/
│   ├── data/
│   │   ├── types.ts
│   │   ├── constants.ts
│   │   └── mockData.ts
│   ├── lib/
│   │   ├── dates.ts
│   │   ├── scoring.ts
│   │   └── normalization.ts
│   └── styles/
├── db/
│   ├── schema.ts
│   ├── migrations/
│   ├── seed.ts
│   └── client.ts
├── scripts/
│   ├── import-companies.ts
│   └── export-obsidian.ts
└── tests/
```

## Data flow

```text
React UI
  -> typed client helpers
  -> Electron preload API
  -> IPC handlers
  -> data service
  -> SQLite / filesystem
```

## Important security rule

Do not expose raw Node APIs directly to the renderer. Use a narrow preload API.

## Backups

Early app should support manual export/backup:

- Export SQLite database copy
- Export all entities to CSV
- Export Markdown to Obsidian folder

## Import system architecture

Imports should use a preview-before-commit flow.

1. User selects file
2. App parses into staging rows
3. App normalizes company names
4. App suggests duplicates
5. User maps categories and priorities
6. User confirms import
7. App writes to SQLite

## AI features later

AI should not be required for the app to work.

Later possible AI helpers:

- Next-best-action suggestions
- Company research summary generator
- Resume bullet improver
- Interview story formatter
- Follow-up email draft helper
- Role-fit scoring explanation

Do not add AI until the core data app is stable.

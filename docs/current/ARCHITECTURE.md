# Architecture

PostGradOS is a local-first Electron app. The repository root is the app root.

## Runtime Shape

- `app/electron/main.ts` owns the Electron lifecycle and IPC handlers.
- `app/electron/preload.cjs` exposes a narrow `window.postgrad` API to the renderer.
- `app/electron/services/database.ts` owns sql.js setup, schema creation, seed data, CRUD, dashboard snapshots, and settings persistence.
- `src/main.tsx` mounts the React renderer.
- `src/app/App.tsx` owns top-level app state, routing, modals, detail panel orchestration, and mutation flow.
- `src/features/*` owns page-level UI.
- `src/components/*` owns reusable presentational controls.
- `src/lib/*` owns pure rules, formatting, date, and lookup helpers.
- `src/types/index.ts` owns shared renderer/preload-facing TypeScript types.

## Data Flow

```text
React UI
  -> getPostgradApi()
  -> window.postgrad preload API
  -> Electron IPC
  -> app/electron/services/database.ts
  -> local sql.js SQLite file
```

The renderer does not receive raw Node APIs and does not directly access the filesystem.

## Local-First Boundary

Current writes stay on the local machine. There is no auth, cloud sync, hosted backend, scraping, browser automation, AI agent, or auto-apply workflow.

## Backend Refactor Note

`app/electron/services/database.ts` is still large. It is working and sits on the IPC boundary, so it was intentionally not split during the repo cleanup. The next safe backend refactor should split it by domain after adding service-level tests or keeping the existing acceptance smoke tight.

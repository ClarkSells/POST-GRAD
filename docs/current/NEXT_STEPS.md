# Next Steps

1. Validate the fresh-start data hygiene pass.
2. Build CSV import only after the clean default state stays stable.
3. Build Obsidian Markdown export.
4. Add backup/restore.
5. Package Windows app.
6. Add AI helper features only after the local-first core is stable.

## Current Default App State

- Company Bank is seeded.
- Role Targets are seeded.
- User activity starts empty.
- Contacts, applications, tasks, and interactions are user-created only.
- Demo data is not loaded by default.

## Immediate Cleanup Checklist

- Keep npm scripts runnable from the repo root.
- Keep `src/app/App.tsx` focused on orchestration.
- Keep page components under `src/features`.
- Keep shared UI under `src/components`.
- Keep pure rules under `src/lib`.
- Keep historical docs in `archive/legacy-docs`.

## Next Technical Task

After fresh-start validation passes, start the CSV import phase with a staged import table, duplicate detection, conflict review, and explicit promotion. Do not write imported rows directly into canonical records without review.

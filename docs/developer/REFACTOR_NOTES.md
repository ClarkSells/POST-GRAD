# Refactor Notes

## Files Moved

- App contents moved from `postgrad-career-command-center-starter-kit/postgrad-career-command-center/` to the repository root.
- `src/App.tsx` moved to `src/app/App.tsx`.
- `src/types.ts` moved to `src/types/index.ts`.
- Shared UI controls moved to `src/components/`.
- Page components moved to `src/features/`.
- Shared app constants and search helpers moved to `src/app/`.
- Date, formatting, and entity lookup helpers moved to `src/lib/`.

## Archived

- Legacy phase plans moved to `archive/legacy-docs/phase-plans/`.
- Old Codex prompts moved to `archive/legacy-docs/old-prompts/`.
- Old specs, product vision drafts, design notes, and planning docs moved to `archive/legacy-docs/old-specs/`.
- Old roadmap drafts moved into the legacy archive when they were no longer the source of truth.

## Risky Areas

- `app/electron/services/database.ts` is still large and owns important IPC-backed behavior.
- `app/electron/services/seedTargets.ts` is very large because it contains seed target data.
- Acceptance smoke checks literal renderer labels, so label changes need matching smoke updates.
- The detail panel and modal form renderer are still dense.

## Files Still Too Large

- `app/electron/services/database.ts`
- `app/electron/services/seedTargets.ts`
- `src/features/details/DetailPanel.tsx`
- `src/features/modals/EntityModal.tsx`

## Suggested Next Refactor

After this cleanup is validated, split `EntityModal` by entity form first. Then split `DetailPanel` by selected entity. Split the database service only after adding stronger service-level tests or preserving the current IPC smoke coverage.

# Roadmap

## Current Priority

1. Finish cleanup/refactor.
2. Build CSV import.
3. Build Obsidian Markdown export.
4. Add backup/restore.
5. Package Windows app.
6. Add AI helper features only after the local-first core is stable.

## Working Baseline

The app already supports the Phase 2+ local CRM baseline: companies, role targets, applications, contacts, tasks, interactions, Mission Control, resume/interview surfaces, weekly plan, settings, seed data, and smoke/acceptance checks.

## Next Milestones

### M1 Cleanup Complete

- App runs from repository root.
- Docs are current.
- Legacy docs are archived.
- Renderer source is split into app, components, features, hooks, lib, and types.
- Existing checks pass.

### M2 CSV Import

- Stage imported rows before promotion.
- Detect duplicate companies and contacts.
- Show conflicts before writing.
- Preserve local-first SQLite behavior.

### M3 Obsidian Markdown Export

- Export current records to Markdown.
- Avoid overwriting handwritten notes silently.
- Keep export destination user-controlled.

### M4 Backup and Restore

- Add explicit local backup creation.
- Add restore guardrails.
- Keep backups outside generated build outputs.

### M5 Windows Packaging

- Package a Windows desktop build.
- Verify production Electron renderer load.
- Document install and data-location behavior.

### M6 AI Later

AI helpers can be considered only after import, export, backup, and packaging are stable.

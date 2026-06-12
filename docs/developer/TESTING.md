# Testing

Run checks from the repository root.

```powershell
npm.cmd install
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run acceptance
```

Optional Electron smoke checks:

```powershell
npm.cmd run smoke:electron
npm.cmd run smoke:window
```

## Notes

- `npm.cmd run build` already runs typecheck, renderer build, and Electron build.
- `scripts/acceptance-smoke.mjs` is a structural and literal-marker smoke check.
- If visible labels such as `Add Company`, `Add Application`, `Add Contact`, `Add Task`, `Log Interaction`, `Weekly Plan`, `Export Preview`, or `Today's Career Moves` change, update the acceptance smoke script in the same change.

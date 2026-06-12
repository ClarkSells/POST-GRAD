# Open Questions

Use this file to track decisions before and during development.

## Naming

- Should the final app name be PostGradOS, Career Command Center, Offer Pipeline, or Clark Career CRM?
- Should the app window title include Clark's name?

## Data and sync

- Should Obsidian sync be one-way export only, or eventually two-way?
- Should the SQLite file live in the app data folder or inside the project folder?
- Should backups be automatic or manual?

## Import strategy

- Should the first import target be CSV or `.canvas`?
- Should `.canvas` import try to preserve visual groups/categories?
- Should imported companies default to Watchlist or category-based priority?

## Reminders

- Should reminders live only in the app?
- Should they export to Google Calendar later?
- Should overdue tasks appear on launch?

## AI features

- Should AI features run through OpenAI API, local model, or manual prompt copy/paste?
- Should AI write directly to the database or only generate drafts/previews?
- What data should never be sent to an external model?

## Career strategy

- Should DFW be the default city focus?
- Should Denver be treated as a secondary market?
- Should roles be grouped by CRE lane or by company type?
- What is the highest-priority post-grad lane right now?

## UI

- Should application pipeline default to Kanban or table?
- Should Company Bank default to table or card/grid?
- Should Mission Control include charts in Phase 1 or only cards?

## Technical

- Drizzle or Prisma?
- Electron Forge or electron-builder?
- shadcn/ui or custom Tailwind components?
- Vite or another bundler?

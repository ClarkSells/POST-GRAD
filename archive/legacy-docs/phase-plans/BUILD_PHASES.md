# Build Phases

## Phase 0 — Planning repo only

Goal: Create the project brain.

Deliverables:

- Planning docs
- Product vision
- Feature spec
- Data model
- Database schema draft
- Design system
- Technical architecture
- Prompts for Codex
- Sample company data
- Sample contact/application data

No app code yet.

---

## Phase 1 — App scaffold

Goal: Create the local Windows app shell.

Scope:

- Electron + React + TypeScript scaffold
- Sidebar navigation
- Dark command-center theme
- Placeholder pages
- SQLite initialization
- Mock/seed data
- Mission Control dashboard with sample cards
- Company Bank table with seed data
- Application Pipeline placeholder
- Contacts placeholder
- README setup instructions

Out of scope:

- Full CRUD
- AI features
- Import tools
- Obsidian export
- Gmail/calendar integration

---

## Phase 2 — Core CRUD

Goal: Make the app usable as a database.

Scope:

- Create/read/update/delete companies
- CRUD contacts
- CRUD applications
- CRUD tasks
- CRUD interactions
- Search and filters
- Modals/drawers/forms
- Badges and overdue highlighting

---

## Phase 3 — Company bank import

Goal: Bring in large company lists.

Scope:

- CSV import
- `.canvas` JSON import
- Import preview screen
- Duplicate detection
- Category mapper
- Bulk priority assignment
- Commit imported companies to SQLite

---

## Phase 4 — Application pipeline

Goal: Track role processes cleanly.

Scope:

- Kanban board
- Drag/drop stage changes
- Table view
- Application detail drawer
- Resume version link
- Referral contact link
- Follow-up date creation

---

## Phase 5 — Networking CRM

Goal: Make relationship follow-up strong.

Scope:

- Contact detail page/drawer
- Warmth scoring
- Interaction timeline
- Next-touch logic
- Referral potential
- Relationship type filters
- Coffee chat tracker

---

## Phase 6 — Dashboard intelligence

Goal: The app tells Clark what to do.

Scope:

- Follow-ups due today
- Overdue tasks
- A-tier companies with no contacts
- Applications needing follow-up
- Contacts not touched recently
- Weekly goal progress
- Next-best-action list based on rules

---

## Phase 7 — Resume and interview bank

Goal: Store career proof.

Scope:

- Resume versions
- Bullet bank
- STAR story builder
- Interview answers
- Role-specific talking points
- Project writeups

---

## Phase 8 — Obsidian export

Goal: Connect to Clark's vault.

Scope:

- Export company profiles as Markdown
- Export contact profiles as Markdown
- Export application summaries
- Export weekly report
- Export interview story bank
- Export company lane index

---

## Phase 9 — Polish and packaging

Goal: Make it feel like a real app.

Scope:

- Windows icon
- App name and installer
- Error handling
- Backup/restore
- UI polish
- Performance optimization
- Keyboard shortcuts
- Search improvements

---

## Phase 10 — AI helper features

Goal: Add intelligence after the data foundation is stable.

Scope:

- Next-best-action assistant
- Resume bullet rewrite helper
- Follow-up email draft helper
- Interview prep generator
- Company research summary generator
- Role-fit explanation

AI features must not break local-first core functionality.

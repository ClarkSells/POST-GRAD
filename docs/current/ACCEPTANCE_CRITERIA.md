# Acceptance Criteria

## Phase 0 acceptance

Phase 0 is complete when:

- Repo has detailed planning docs
- Codex has a clear read-first brief
- Feature spec is complete enough to build from
- Data model is defined
- Database schema draft exists
- Design system exists
- Build phases exist
- Prompts exist
- Sample data exists
- No unnecessary app code has been created yet

## Phase 1 acceptance

Phase 1 is complete when:

- App runs locally on Windows using npm scripts
- Electron shell opens without errors
- React UI loads
- Sidebar navigation works
- Placeholder pages exist:
  - Mission Control
  - Companies
  - Applications
  - Contacts
  - Follow-Ups
  - Resume Bank
  - Weekly Plan
  - Exports
  - Settings
- Dark command-center theme is implemented
- SQLite database initializes locally
- Seed data can load
- Mission Control shows sample dashboard cards
- Company Bank table shows seed data
- Application Pipeline placeholder exists
- Contacts placeholder exists
- README has setup instructions
- No cloud database is required

## Phase 2 acceptance

Phase 2 is complete when:

- Companies can be created, edited, deleted, searched, and filtered
- Contacts can be created, edited, deleted, searched, and filtered
- Applications can be created, edited, deleted, searched, and filtered
- Tasks can be created, edited, deleted, searched, and filtered
- Interactions can be logged
- Forms validate required fields
- Status badges display correctly
- Priority badges display correctly
- Overdue follow-ups are highlighted
- Data persists after app restart

## Phase 3 acceptance

Phase 3 is complete when:

- User can import company CSV
- User can import Obsidian `.canvas` file
- Import preview screen displays parsed rows
- User can remove bad rows before commit
- Duplicate detection suggests possible matches
- User can map categories
- User can assign priorities in bulk
- Import writes clean records to SQLite
- Import errors are shown clearly

## Phase 4 acceptance

Phase 4 is complete when:

- Application pipeline has Kanban view
- Application pipeline has table view
- Stage changes persist
- Application cards link to company and referral contact
- Follow-up dates generate tasks or reminders
- User can filter by role lane, company, status, location, and priority

## Phase 5 acceptance

Phase 5 is complete when:

- Contacts have interaction timelines
- Warmth score is visible and editable
- Next-touch dates drive follow-up queue
- Contacts can be filtered by relationship type
- Referral potential is visible
- Coffee chat tracker exists

## Phase 6 acceptance

Phase 6 is complete when Mission Control can show:

- Follow-ups due today
- Overdue tasks
- Applications needing follow-up
- A-tier companies with no contacts
- Warm contacts not touched recently
- Weekly goal progress
- Rule-based next-best-actions

## Phase 7 acceptance

Phase 7 is complete when:

- Resume versions can be tracked
- Resume bullets can be saved
- STAR stories can be created
- Interview answers can be stored
- Stories can be tagged by skill and prompt type
- Application records can link to resume versions

## Phase 8 acceptance

Phase 8 is complete when:

- User can select an Obsidian export folder
- Companies export to Markdown
- Contacts export to Markdown
- Applications export to Markdown
- Weekly reports export to Markdown
- Export files include frontmatter and backlinks
- Export does not destroy existing files without confirmation

## Phase 9 acceptance

Phase 9 is complete when:

- App can be packaged for Windows
- App has icon/name
- Basic backup/restore works
- Performance is acceptable with thousands of companies/contacts
- Error states are handled cleanly
- UI feels polished

## Quality bar

The app should always be:

- Stable
- Local-first
- Easy to back up
- Fast to navigate
- Useful without AI
- Specific to Clark's CRE career search

# 09 — Non-Goals

This file prevents overbuilding.

## Not Phase 1

- Job board scraping
- Auto-applying to jobs
- Cloud sync
- Team collaboration
- User accounts
- Billing/subscriptions
- Mobile app
- Gmail integration
- Google Calendar integration
- AI chat interface
- Browser extension
- Complex permissions

## Not the product

PostGradOS is not:

- Indeed clone
- LinkedIn clone
- Generic CRM
- Notion clone
- Job board aggregator
- Recruiting spam tool
- Resume-only app

## Things to avoid

- Building every feature before data persistence works
- Scraping websites before the company/contact schema is stable
- Overcomplicating with auth
- Using cloud services for local private data without a reason
- Creating a beautiful dashboard with no usable CRUD
- Losing the CRE-specific focus

## When in doubt

Build the boring useful thing first.

1. Store the data.
2. Link the data.
3. Surface the next action.
4. Export the data.
5. Polish later.

# Design System

## Design target

PostGradOS should feel like:

```text
Bloomberg Terminal + CRE brokerage CRM + personal execution dashboard.
```

It should not look like a cute job board, a generic task app, or a basic student project.

## Visual style

- Dark background
- Dense information layout
- Clean cards
- Green/gold accent system
- Sharp tables
- Status badges
- Subtle borders
- Minimal gradients
- High contrast
- Strong typography hierarchy

## Color palette

Suggested semantic colors:

| Use | Color idea | Notes |
|---|---|---|
| Background | near-black / deep navy | Main app shell |
| Surface | charcoal / dark slate | Cards and panels |
| Primary | STRIVE-style green | Active states, priority actions |
| Gold | muted gold | Wins, offers, proof bank |
| Blue | slate/steel blue | Data, neutral info |
| Purple | muted purple | Networking/relationship layer |
| Orange | amber/orange | Due soon, warnings |
| Red | muted red | Overdue, rejected, urgent |
| Gray | neutral gray | Watchlist, inactive |
| White | off-white | Main text |

## Status badge examples

Application statuses:

- Saved — gray
- Need Referral — purple
- Applied — blue
- Follow-Up Needed — orange
- Phone Screen — blue
- First Round — blue/green
- Second Round — green
- Final Round — gold
- Offer — gold
- Rejected — red
- Paused — gray

Company priority:

- A — green/gold
- B — blue
- C — gray
- Watchlist — muted gray

Warmth score:

- 1 — gray
- 2 — blue-gray
- 3 — blue
- 4 — green
- 5 — gold

## Layout principles

1. **Dashboard first**: The home page should give immediate next actions.
2. **Tables for power**: Company/contact/application data should use dense tables with filters.
3. **Kanban only where useful**: Application pipeline can be Kanban, but tables should also exist.
4. **Fast entry**: Quick-add forms matter more than fancy visual effects.
5. **Everything links**: Companies, contacts, applications, tasks, and interactions should cross-link.
6. **No wasted space**: This is a productivity dashboard, not a marketing website.

## Components

Core components to build eventually:

- Sidebar navigation
- Top command bar
- Dashboard stat cards
- Filterable data table
- Entity detail drawer
- Quick-add modal
- Status badge
- Priority badge
- Warmth score indicator
- Follow-up queue item
- Kanban card
- Markdown export preview
- Import preview table

## Navigation

Sidebar sections:

```text
Mission Control
Companies
Applications
Contacts
Follow-Ups
Resume Bank
Weekly Plan
Exports
Settings
```

## App mood board words

- Premium
- Sharp
- Local-first
- CRE-focused
- Tactical
- Finance dashboard
- Quietly intense
- Organized chaos converted into execution

## UI non-goals

Avoid:

- Big empty cards with no data
- Bright childish colors
- Confetti animations
- Generic job board feel
- Overly round startup SaaS look
- Login screens before local data works
- AI chat taking over the UI early

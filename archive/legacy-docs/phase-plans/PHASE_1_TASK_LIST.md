# Phase 1 Task List

## Goal

Create the first working local desktop shell for PostGradOS.

## Tasks

### 1. Project scaffold

- Initialize Electron + React + TypeScript project
- Configure Vite or equivalent
- Configure npm scripts
- Configure TypeScript
- Configure linting if reasonable

### 2. App shell

- Create main Electron process
- Create preload bridge
- Create React renderer
- Create sidebar layout
- Create top bar
- Create routing

### 3. Pages

Create placeholder pages:

- Mission Control
- Company Bank
- Application Pipeline
- Contacts
- Follow-Ups
- Resume Bank
- Weekly Plan
- Exports
- Settings

### 4. Styling

- Add TailwindCSS
- Implement dark theme
- Create basic card/table/badge components
- Use design direction from DESIGN_SYSTEM.md

### 5. SQLite initialization

- Add SQLite dependency
- Create local database file
- Implement safe initialization
- Add seed data loader

### 6. Seed data

- Add sample companies
- Add sample contacts
- Add sample applications
- Add sample tasks

### 7. Mission Control mock dashboard

Show cards for:

- Active applications
- Follow-ups due
- Warm contacts
- A-tier targets
- Interviews

### 8. Company Bank seed table

Show seed companies in a filterable table if simple.

### 9. README update

Document:

- Install command
- Dev command
- Build command if available
- App architecture
- Current phase status

## Out of scope

- Full CRUD
- Import tools
- AI features
- Auth
- Cloud sync
- Job scraping

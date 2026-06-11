# Feature Specification

This document defines the core modules of PostGradOS.

## 1. Mission Control

### Purpose

The daily command dashboard. It should show what matters today.

### Main widgets

- Active applications count
- Follow-ups due today
- Overdue follow-ups
- Warm contacts count
- A-tier company targets
- Interviews scheduled
- Weekly goal progress
- Today's career moves
- Hot applications
- Warmest relationships

### Actions

- Mark task done
- Snooze follow-up
- Open linked company/contact/application
- Create quick task
- Log quick interaction

### Success state

Clark can open this page and know what to do next within 30 seconds.

---

## 2. Company Bank

### Purpose

Central database of companies Clark might target.

### Main fields

- Name
- Category/lane
- Priority: A, B, C, Watchlist
- City/market focus
- Website
- Careers URL
- LinkedIn URL
- Status
- Fit score
- Notes
- Linked contacts
- Linked applications

### Filters

- Category
- Priority
- Status
- City focus
- Fit score
- Has contacts / no contacts
- Has active application / no active application

### Status values

- Not Researched
- Researching
- Target
- Networked
- Applied
- Interviewing
- Rejected
- Paused
- Future Watchlist

### Success state

Clark can see every target firm, why it matters, who he knows there, and the next action.

---

## 3. Application Pipeline

### Purpose

Kanban board and table for tracking role processes.

### Pipeline stages

- Saved
- Need Referral
- Applied
- Follow-Up Needed
- Phone Screen
- First Round
- Second Round
- Final Round
- Offer
- Rejected
- Paused

### Application fields

- Company
- Role title
- Location
- Role lane
- Application URL
- Status
- Date applied
- Next follow-up date
- Resume version used
- Cover letter version
- Referral contact
- Probability score
- Notes

### Success state

No active application gets forgotten.

---

## 4. Networking CRM

### Purpose

Relationship tracker for alumni, brokers, recruiters, STRIVE contacts, OU contacts, Delt contacts, family friends, and cold outreach.

### Contact fields

- Name
- Company
- Title
- Email
- Phone
- LinkedIn
- Relationship type
- Warmth score
- Last touch date
- Next touch date
- Referral potential
- Notes

### Warmth score

```text
1 = cold / target only
2 = contacted or replied once
3 = knows Clark
4 = warm relationship
5 = champion / referral source
```

### Relationship types

- STRIVE
- OU
- Delt
- Family Friend
- Cold Outreach
- Alumni
- Broker
- Recruiter
- Developer
- Investor
- Classmate
- Professor

### Success state

Clark knows who to contact, who is warm, who can refer him, and who needs follow-up.

---

## 5. Follow-Up Command Center

### Purpose

Dedicated page for relationship and application follow-ups.

### Follow-up types

- Email
- Call
- LinkedIn message
- Coffee chat request
- Thank-you note
- Referral ask
- Application follow-up
- Interview follow-up

### Views

- Due today
- Overdue
- Upcoming 7 days
- By priority
- By contact/company/application

### Success state

Follow-up discipline becomes automatic.

---

## 6. Resume & Interview Bank

### Purpose

Store reusable proof: resume bullets, internship wins, project stories, deal stories, technical skills, and interview answers.

### Objects

- Resume versions
- Bullet bank
- STAR stories
- Interview answers
- Market research briefs
- Technical project writeups
- Cold email templates
- Thank-you templates

### STAR story fields

- Title
- Skill shown
- Situation
- Task
- Action
- Result
- Best-used-for prompt
- Related company/application

### Success state

Clark can quickly build a role-specific resume and prep for interviews with strong examples.

---

## 7. Weekly Game Plan

### Purpose

Convert career goals into weekly execution.

### Weekly targets

- New contacts added
- Follow-ups sent
- Coffee chats requested
- Applications submitted
- Companies researched
- Resume bullet improvements
- Interview stories polished

### Success state

Clark can track whether he is actually doing enough each week.

---

## 8. Obsidian Export

### Purpose

Export app data into Clark's Obsidian vault.

### Export types

- Company profile Markdown
- Contact profile Markdown
- Application summary Markdown
- Weekly job report
- Networking map summary
- Interview story bank
- Company lane index

### Success state

PostGradOS can feed Clark's broader Obsidian/Canvas career planning system.

---

## 9. Settings

### Purpose

App preferences and local file paths.

### Settings

- Obsidian vault export path
- Default city focus
- Default role lane
- Theme settings
- Backup/export folder
- CSV import defaults
- Canvas import defaults

### Success state

Clark can configure the app without editing code.

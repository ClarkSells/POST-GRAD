# Data Model

This document defines the conceptual data model before implementation.

## Entity overview

```text
Company ──< Contact
Company ──< Application
Company ──< Interaction
Contact ──< Interaction
Application ──< Task
Contact ──< Task
Company ──< Task
ResumeVersion ──< Application
Tag ──< CompanyTag / ContactTag / ApplicationTag
WeeklyGoal ──< Task
```

## companies

Tracks firms Clark may target.

| Field | Type | Required | Example | Notes |
|---|---:|---:|---|---|
| id | string/uuid | yes | comp_001 | Primary key |
| name | text | yes | Prologis | Unique normalized name preferred |
| category | text | yes | Industrial | See company categories |
| priority | text | yes | A | A, B, C, Watchlist |
| city_focus | text | no | DFW | DFW, Denver, National, etc. |
| website | text | no | https://... | Main website |
| careers_url | text | no | https://... | Careers page |
| linkedin_url | text | no | https://... | Company LinkedIn |
| status | text | yes | Target | Current recruiting status |
| fit_score | integer | no | 92 | 0-100 |
| notes | text | no | Strong industrial fit | Freeform notes |
| created_at | datetime | yes | 2026-06-11 | |
| updated_at | datetime | yes | 2026-06-11 | |

## contacts

Tracks people who matter.

| Field | Type | Required | Example | Notes |
|---|---:|---:|---|---|
| id | string/uuid | yes | con_001 | Primary key |
| company_id | FK | no | comp_001 | Nullable for unassigned contacts |
| name | text | yes | Jane Smith | |
| title | text | no | Industrial Broker | |
| email | text | no | jane@example.com | |
| phone | text | no | 555-555-5555 | |
| linkedin_url | text | no | https://... | |
| relationship_type | text | yes | Alumni | See relationship types |
| warmth_score | integer | yes | 3 | 1-5 |
| referral_potential | integer | no | 4 | 1-5 |
| last_touch_date | date | no | 2026-06-01 | |
| next_touch_date | date | no | 2026-06-15 | |
| notes | text | no | Met through STRIVE | |
| created_at | datetime | yes | | |
| updated_at | datetime | yes | | |

## applications

Tracks role processes.

| Field | Type | Required | Example | Notes |
|---|---:|---:|---|---|
| id | string/uuid | yes | app_001 | Primary key |
| company_id | FK | yes | comp_001 | |
| role_title | text | yes | Capital Markets Analyst | |
| location | text | no | Dallas, TX | |
| role_lane | text | yes | Capital Markets | |
| application_url | text | no | https://... | |
| status | text | yes | Applied | Pipeline stage |
| date_applied | date | no | 2026-12-10 | |
| next_follow_up_date | date | no | 2026-12-17 | |
| resume_version_id | FK | no | resume_001 | |
| referral_contact_id | FK | no | con_001 | |
| probability_score | integer | no | 60 | 0-100 |
| notes | text | no | Need referral | |
| created_at | datetime | yes | | |
| updated_at | datetime | yes | | |

## interactions

Tracks touches with people/companies.

| Field | Type | Required | Example | Notes |
|---|---:|---:|---|---|
| id | string/uuid | yes | int_001 | Primary key |
| contact_id | FK | no | con_001 | |
| company_id | FK | no | comp_001 | |
| application_id | FK | no | app_001 | |
| interaction_type | text | yes | Coffee Chat | Email, call, meeting, etc. |
| date | datetime | yes | 2026-06-11 | |
| summary | text | yes | Discussed industrial roles | |
| next_step | text | no | Send resume | |
| follow_up_date | date | no | 2026-06-18 | |
| created_at | datetime | yes | | |

## tasks

Tracks actions.

| Field | Type | Required | Example | Notes |
|---|---:|---:|---|---|
| id | string/uuid | yes | task_001 | Primary key |
| title | text | yes | Follow up with JLL contact | |
| due_date | date | no | 2026-06-15 | |
| priority | text | yes | High | Low, Medium, High, Critical |
| status | text | yes | Open | Open, Done, Snoozed, Canceled |
| linked_company_id | FK | no | comp_001 | |
| linked_contact_id | FK | no | con_001 | |
| linked_application_id | FK | no | app_001 | |
| notes | text | no | Mention market brief | |
| created_at | datetime | yes | | |
| updated_at | datetime | yes | | |

## resume_versions

Tracks role-specific resumes.

Fields:

- id
- name
- target_lane
- file_path
- notes
- created_at
- updated_at

Examples:

- Industrial Investment Sales Resume
- Capital Markets Analyst Resume
- CRE Data / Research Resume

## interview_stories

Tracks STAR stories.

Fields:

- id
- title
- skill_shown
- situation
- task
- action
- result
- best_used_for
- linked_company_id
- linked_application_id
- tags
- created_at
- updated_at

## weekly_goals

Tracks weekly career execution.

Fields:

- id
- week_start_date
- week_end_date
- new_contacts_goal
- follow_ups_goal
- coffee_chats_goal
- applications_goal
- companies_researched_goal
- resume_updates_goal
- stories_polished_goal
- notes

## documents

Tracks files connected to the job search.

Fields:

- id
- title
- document_type
- file_path
- linked_company_id
- linked_contact_id
- linked_application_id
- notes
- created_at
- updated_at

## tags

Reusable labels.

Example tags:

- DFW
- Industrial
- Capital Markets
- Warm Intro
- Alumni
- High Priority
- Needs Follow-Up
- Internship Win
- Interview Story

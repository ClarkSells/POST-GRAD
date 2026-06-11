# 05 — Application Pipeline

## Purpose

Track every role from saved idea to final result.

## Pipeline stages

```text
Saved
Need Referral
Applied
Follow-Up Needed
Phone Screen
First Round
Second Round
Final Round
Offer
Rejected
Paused
```

## Role lanes

- Industrial Investment Sales
- Capital Markets
- Debt & Structured Finance
- Acquisitions
- Asset Management
- Development
- Research Analyst
- Brokerage Operations
- CRE Data / Tech
- Multifamily
- Retail / Net Lease
- Land

## Application detail fields

- Company
- Role title
- Location
- Role lane
- Application URL
- Date saved
- Date applied
- Status
- Referral contact
- Resume version used
- Cover letter used
- Next follow-up date
- Probability score
- Notes

## Application scoring

Suggested probability score factors:

- Role fit
- Resume fit
- Warm contact/referral
- Location fit
- Company priority
- Application freshness
- Interview progress

## Dashboard triggers

Applications should trigger dashboard items when:

- Status is Need Referral
- Status is Applied and no follow-up scheduled
- Follow-up date is today/overdue
- Interview happened and thank-you not logged
- Application is active but untouched for 14+ days

## Application profile template

```markdown
# {{role_title}} — {{company_name}}

## Snapshot

- Status:
- Location:
- Lane:
- Date Applied:
- Next Follow-Up:
- Referral Contact:
- Resume Version:

## Why this role fits

## Key requirements

## Notes

## Next action
```

# 06 — Dashboard Logic

Mission Control should use simple rules before any AI is added.

## Today's Career Moves

Generate a ranked list of actions from the database.

### Rule examples

1. Overdue follow-ups always surface first.
2. Interview thank-you notes due within 24 hours surface as urgent.
3. A-tier companies with no contacts become research/networking actions.
4. Active applications with no follow-up date become cleanup actions.
5. Warm contacts not touched in 30+ days become relationship actions.
6. Companies marked Target but Not Researched become research actions.
7. Weekly goals with low progress become execution actions.

## Dashboard cards

Top row:

- Active Applications
- Follow-Ups Due
- Warm Contacts
- A-Tier Targets
- Interviews

Middle:

- Today's Career Moves
- Application Pipeline
- Follow-Up Queue

Bottom:

- Target Companies by Lane
- Networking Heat Map
- Weekly Goals

## Next-best-action priority order

1. Urgent deadline or interview follow-up
2. Overdue follow-up tied to active application
3. Warm contact follow-up
4. A-tier company with no contact
5. Application stuck in Need Referral
6. Resume/story prep for upcoming interview
7. Weekly goal gap

## Example output

```text
1. Send thank-you email to Jane at JLL — interview was yesterday.
2. Follow up with Michael at CBRE — next touch date is overdue.
3. Research Eastdil Dallas analyst roles — A-tier target has no company notes.
4. Add 2 contacts at Prologis — A-tier industrial target has no warm contacts.
5. Polish industrial ownership research story — needed for upcoming interview prep.
```

## No AI required

All of this can be rule-based at first. AI can later rewrite or summarize the actions, but should not be needed to calculate them.

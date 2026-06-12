# 07 — Obsidian Export

## Purpose

Export structured app data into Clark's Obsidian vault.

## Export folder structure

```text
PostGrad Career Vault/
├── Companies/
├── Contacts/
├── Applications/
├── Weekly Reports/
├── Resume Bank/
├── Interview Stories/
├── Market Research/
└── Indexes/
```

## Markdown frontmatter

Company export example:

```yaml
---
type: company
category: Industrial
priority: A
status: Target
city_focus: DFW
fit_score: 92
created: 2026-06-11
updated: 2026-06-11
---
```

## Company markdown template

```markdown
# {{company_name}}

## Snapshot

- Category: {{category}}
- Priority: {{priority}}
- Status: {{status}}
- City Focus: {{city_focus}}
- Fit Score: {{fit_score}}

## Contacts

{{linked_contacts}}

## Applications

{{linked_applications}}

## Notes

{{notes}}

## Next Actions

{{next_actions}}
```

## Contact markdown template

```markdown
# {{contact_name}}

## Snapshot

- Company: [[{{company_name}}]]
- Title: {{title}}
- Relationship Type: {{relationship_type}}
- Warmth Score: {{warmth_score}}
- Last Touch: {{last_touch_date}}
- Next Touch: {{next_touch_date}}

## Interaction History

{{interaction_history}}

## Notes

{{notes}}
```

## Export rules

- Never overwrite existing user-edited files without confirmation.
- Use stable filenames based on normalized names.
- Include backlinks where useful.
- Exports should be readable even outside the app.
- First implementation can be one-way only.

## Future canvas export

Potential later feature:

- Generate `.canvas` maps from company categories
- Create cards for A-tier companies
- Link company markdown notes to canvas cards
- Color cards by category or priority

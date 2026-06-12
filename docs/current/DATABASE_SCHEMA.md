# Database Schema Draft

Preferred database: SQLite.

Preferred ORM: Drizzle ORM or Prisma. Drizzle may be simpler and more transparent for a local-first Electron app.

## Design goals

- Local SQLite database file
- No cloud database required
- Easy seed and migration process
- Easy backup/export
- Clear relationships between companies, contacts, applications, interactions, and tasks
- Avoid premature complexity

## SQLite table draft

```sql
CREATE TABLE companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Watchlist',
  city_focus TEXT,
  website TEXT,
  careers_url TEXT,
  linkedin_url TEXT,
  status TEXT NOT NULL DEFAULT 'Not Researched',
  fit_score INTEGER DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE contacts (
  id TEXT PRIMARY KEY,
  company_id TEXT,
  name TEXT NOT NULL,
  title TEXT,
  email TEXT,
  phone TEXT,
  linkedin_url TEXT,
  relationship_type TEXT NOT NULL DEFAULT 'Cold Outreach',
  warmth_score INTEGER NOT NULL DEFAULT 1,
  referral_potential INTEGER DEFAULT 1,
  last_touch_date TEXT,
  next_touch_date TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

CREATE TABLE applications (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  role_title TEXT NOT NULL,
  location TEXT,
  role_lane TEXT NOT NULL,
  application_url TEXT,
  status TEXT NOT NULL DEFAULT 'Saved',
  date_applied TEXT,
  next_follow_up_date TEXT,
  resume_version_id TEXT,
  referral_contact_id TEXT,
  probability_score INTEGER DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (resume_version_id) REFERENCES resume_versions(id),
  FOREIGN KEY (referral_contact_id) REFERENCES contacts(id)
);

CREATE TABLE interactions (
  id TEXT PRIMARY KEY,
  contact_id TEXT,
  company_id TEXT,
  application_id TEXT,
  interaction_type TEXT NOT NULL,
  date TEXT NOT NULL,
  summary TEXT NOT NULL,
  next_step TEXT,
  follow_up_date TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (contact_id) REFERENCES contacts(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (application_id) REFERENCES applications(id)
);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  due_date TEXT,
  priority TEXT NOT NULL DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'Open',
  linked_company_id TEXT,
  linked_contact_id TEXT,
  linked_application_id TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (linked_company_id) REFERENCES companies(id),
  FOREIGN KEY (linked_contact_id) REFERENCES contacts(id),
  FOREIGN KEY (linked_application_id) REFERENCES applications(id)
);

CREATE TABLE resume_versions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  target_lane TEXT,
  file_path TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE interview_stories (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  skill_shown TEXT,
  situation TEXT,
  task TEXT,
  action TEXT,
  result TEXT,
  best_used_for TEXT,
  linked_company_id TEXT,
  linked_application_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (linked_company_id) REFERENCES companies(id),
  FOREIGN KEY (linked_application_id) REFERENCES applications(id)
);

CREATE TABLE weekly_goals (
  id TEXT PRIMARY KEY,
  week_start_date TEXT NOT NULL,
  week_end_date TEXT NOT NULL,
  new_contacts_goal INTEGER DEFAULT 5,
  follow_ups_goal INTEGER DEFAULT 5,
  coffee_chats_goal INTEGER DEFAULT 2,
  applications_goal INTEGER DEFAULT 3,
  companies_researched_goal INTEGER DEFAULT 5,
  resume_updates_goal INTEGER DEFAULT 1,
  stories_polished_goal INTEGER DEFAULT 1,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  document_type TEXT NOT NULL,
  file_path TEXT,
  linked_company_id TEXT,
  linked_contact_id TEXT,
  linked_application_id TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (linked_company_id) REFERENCES companies(id),
  FOREIGN KEY (linked_contact_id) REFERENCES contacts(id),
  FOREIGN KEY (linked_application_id) REFERENCES applications(id)
);

CREATE TABLE tags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  color TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE company_tags (
  company_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  PRIMARY KEY (company_id, tag_id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (tag_id) REFERENCES tags(id)
);

CREATE TABLE contact_tags (
  contact_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  PRIMARY KEY (contact_id, tag_id),
  FOREIGN KEY (contact_id) REFERENCES contacts(id),
  FOREIGN KEY (tag_id) REFERENCES tags(id)
);

CREATE TABLE application_tags (
  application_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  PRIMARY KEY (application_id, tag_id),
  FOREIGN KEY (application_id) REFERENCES applications(id),
  FOREIGN KEY (tag_id) REFERENCES tags(id)
);
```

## Index recommendations

```sql
CREATE INDEX idx_companies_category ON companies(category);
CREATE INDEX idx_companies_priority ON companies(priority);
CREATE INDEX idx_companies_status ON companies(status);
CREATE INDEX idx_contacts_company_id ON contacts(company_id);
CREATE INDEX idx_contacts_next_touch ON contacts(next_touch_date);
CREATE INDEX idx_applications_company_id ON applications(company_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_follow_up ON applications(next_follow_up_date);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_tasks_status ON tasks(status);
```

## Normalization rules

For duplicate detection, normalize company names by:

1. Lowercasing
2. Removing punctuation
3. Removing legal suffixes when safe: Inc, LLC, LP, L.P., Corporation, Corp, Company, Co.
4. Collapsing whitespace
5. Preserving meaningful branded terms

Examples:

- `JLL` and `Jones Lang LaSalle` should probably be manually reviewed, not automatically merged.
- `CBRE Group, Inc.` and `CBRE` can be suggested as a duplicate.
- `Eastdil` and `Eastdil Secured` can be suggested as a duplicate.

## Migration principle

Every schema change should have a migration.

No destructive migrations unless:

1. The user approves.
2. A backup is created.
3. The migration is documented.

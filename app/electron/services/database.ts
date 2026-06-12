import { app } from "electron";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import initSqlJs from "sql.js";
import { canvasSeedCompanies, canvasSeedRoleTargets } from "./seedTargets.js";

type SqlDatabase = {
  exec: (sql: string) => Array<{ columns: string[]; values: unknown[][] }>;
  run: (sql: string, params?: unknown[]) => void;
  prepare: (sql: string) => {
    bind: (params?: unknown[]) => boolean;
    step: () => boolean;
    getAsObject: () => Record<string, unknown>;
    free: () => void;
  };
  export: () => Uint8Array;
};

type SqlStatic = {
  Database: new (data?: Uint8Array) => SqlDatabase;
};

type EntityPayload = Record<string, unknown>;

type CompanyRow = {
  id: string;
  name: string;
  category: string;
  priority: string;
  city_focus: string;
  role_lanes: string;
  website: string;
  careers_url: string;
  linkedin_url: string;
  status: string;
  fit_score: number;
  next_action: string;
  notes: string;
  source_group: string;
  source_note: string;
  contactsCount: number;
  applicationsCount: number;
  openTasksCount: number;
  interactionsCount: number;
};

type CompanyInput = Omit<
  CompanyRow,
  "contactsCount" | "applicationsCount" | "openTasksCount" | "interactionsCount" | "source_group" | "source_note"
> & {
  source_group?: string;
  source_note?: string;
};

type ContactRow = {
  id: string;
  company_id: string | null;
  companyName: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  linkedin_url: string;
  relationship_type: string;
  warmth_score: number;
  referral_potential: number;
  last_touch_date: string | null;
  next_touch_date: string | null;
  notes: string;
  openTasksCount: number;
  interactionsCount: number;
};

type ApplicationRow = {
  id: string;
  company_id: string;
  companyName: string;
  role_title: string;
  location: string;
  role_lane: string;
  application_url: string;
  status: string;
  date_applied: string | null;
  next_follow_up_date: string | null;
  referral_contact_id: string | null;
  referralContactName: string;
  probability_score: number;
  notes: string;
  openTasksCount: number;
  interactionsCount: number;
};

type TaskRow = {
  id: string;
  title: string;
  task_type: string;
  due_date: string | null;
  priority: string;
  status: string;
  linked_company_id: string | null;
  linked_contact_id: string | null;
  linked_application_id: string | null;
  linkedCompanyName: string;
  linkedContactName: string;
  linkedApplicationTitle: string;
  completed_at: string | null;
  source: string;
  notes: string;
};

type InteractionRow = {
  id: string;
  contact_id: string | null;
  company_id: string | null;
  application_id: string | null;
  contactName: string;
  companyName: string;
  applicationTitle: string;
  interaction_type: string;
  date: string;
  summary: string;
  next_step: string;
  follow_up_date: string | null;
  created_at: string;
};

type RoleTargetRow = {
  id: string;
  title: string;
  lane: string;
  priority: string;
  status: string;
  target_company_id: string | null;
  targetCompanyName: string;
  notes: string;
  source_group: string;
  source_note: string;
  created_at: string;
  updated_at: string;
};

type DashboardSummary = {
  generatedAt: string;
  databasePath: string;
  stats: {
    activeApplications: number;
    followUpsDue: number;
    overdueFollowUps: number;
    warmContacts: number;
    aTierTargets: number;
    interviews: number;
    companiesWithoutContacts: number;
    staleContacts: number;
  };
  careerMoves: Array<{
    id: string;
    title: string;
    priority: string;
    dueDate: string | null;
    linkedEntity: string;
    kind: string;
  }>;
  pipeline: Array<{
    status: string;
    count: number;
  }>;
  followUps: Array<{
    id: string;
    title: string;
    dueDate: string | null;
    priority: string;
    linkedEntity: string;
  }>;
  warmRelationships: Array<{
    id: string;
    name: string;
    company: string;
    title: string;
    warmthScore: number;
    nextTouchDate: string | null;
  }>;
  companyGaps: Array<{
    id: string;
    name: string;
    priority: string;
    fitScore: number;
    gap: string;
  }>;
};

let sqlStaticPromise: Promise<SqlStatic> | null = null;
let database: SqlDatabase | null = null;
let databasePath: string | null = null;

const schemaSql = `
CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Watchlist',
  city_focus TEXT,
  role_lanes TEXT,
  website TEXT,
  careers_url TEXT,
  linkedin_url TEXT,
  status TEXT NOT NULL DEFAULT 'Not Researched',
  fit_score INTEGER DEFAULT 0,
  next_action TEXT,
  notes TEXT,
  source_group TEXT,
  source_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contacts (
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

CREATE TABLE IF NOT EXISTS applications (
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
  FOREIGN KEY (referral_contact_id) REFERENCES contacts(id)
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  task_type TEXT NOT NULL DEFAULT 'General',
  due_date TEXT,
  priority TEXT NOT NULL DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'Open',
  linked_company_id TEXT,
  linked_contact_id TEXT,
  linked_application_id TEXT,
  completed_at TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (linked_company_id) REFERENCES companies(id),
  FOREIGN KEY (linked_contact_id) REFERENCES contacts(id),
  FOREIGN KEY (linked_application_id) REFERENCES applications(id)
);

CREATE TABLE IF NOT EXISTS interactions (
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

CREATE TABLE IF NOT EXISTS role_targets (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  normalized_title TEXT NOT NULL UNIQUE,
  lane TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'B',
  status TEXT NOT NULL DEFAULT 'Target',
  target_company_id TEXT,
  notes TEXT,
  source_group TEXT,
  source_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (target_company_id) REFERENCES companies(id)
);

CREATE TABLE IF NOT EXISTS resume_versions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  target_lane TEXT,
  file_path TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS interview_stories (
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

CREATE TABLE IF NOT EXISTS weekly_goals (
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

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_companies_priority ON companies(priority);
CREATE INDEX IF NOT EXISTS idx_companies_status ON companies(status);
CREATE INDEX IF NOT EXISTS idx_contacts_company_id ON contacts(company_id);
CREATE INDEX IF NOT EXISTS idx_contacts_next_touch ON contacts(next_touch_date);
CREATE INDEX IF NOT EXISTS idx_applications_company_id ON applications(company_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_interactions_contact ON interactions(contact_id);
CREATE INDEX IF NOT EXISTS idx_interactions_company ON interactions(company_id);
CREATE INDEX IF NOT EXISTS idx_role_targets_priority ON role_targets(priority);
CREATE INDEX IF NOT EXISTS idx_role_targets_status ON role_targets(status);
CREATE INDEX IF NOT EXISTS idx_role_targets_company ON role_targets(target_company_id);
`;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeName(name: string) {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(inc|llc|lp|l p|corporation|corp|company|co|group|the)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeTitle(title: string) {
  return normalizeName(title);
}

function createId(prefix: string) {
  return `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

function normalizeParam(value: unknown) {
  return value === undefined ? null : value;
}

function readText(payload: EntityPayload, key: string, fallback = "") {
  const value = payload[key];
  if (typeof value !== "string") {
    return fallback;
  }
  return value.trim();
}

function readOptionalText(payload: EntityPayload, key: string) {
  const value = readText(payload, key, "");
  return value.length > 0 ? value : null;
}

function readInteger(payload: EntityPayload, key: string, fallback: number, min: number, max: number) {
  const value = payload[key];
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function requireText(payload: EntityPayload, key: string, label: string) {
  const value = readText(payload, key);
  if (!value) {
    throw new Error(`${label} is required.`);
  }
  return value;
}

function assertKnownId(db: SqlDatabase, table: string, id: string | null, label: string) {
  if (!id) {
    return;
  }
  const count = selectValue(db, `SELECT COUNT(*) AS count FROM ${table} WHERE id = ?`, [id]);
  if (count === 0) {
    throw new Error(`${label} was not found.`);
  }
}

async function getSqlStatic() {
  if (!sqlStaticPromise) {
    const require = createRequire(import.meta.url);
    const wasmPath = require.resolve("sql.js/dist/sql-wasm.wasm");
    const wasmDirectory = path.dirname(wasmPath);
    sqlStaticPromise = initSqlJs({
      locateFile: (file: string) => path.join(wasmDirectory, file)
    }) as Promise<SqlStatic>;
  }
  return sqlStaticPromise;
}

function getDbPath() {
  if (!databasePath) {
    databasePath = path.join(app.getPath("userData"), "postgrados.sqlite");
  }
  return databasePath;
}

function saveDatabase() {
  if (!database) {
    return;
  }
  const target = getDbPath();
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, Buffer.from(database.export()));
}

async function ensureDatabase() {
  if (database) {
    return database;
  }

  const SQL = await getSqlStatic();
  const target = getDbPath();
  if (fs.existsSync(target)) {
    database = new SQL.Database(fs.readFileSync(target));
  } else {
    database = new SQL.Database();
  }

  database.exec(schemaSql);
  migrateExistingDatabase(database);
  seedIfEmpty(database);
  seedCanvasTargetUniverse(database);
  seedSupportTablesIfEmpty(database);
  saveDatabase();
  return database;
}

function selectRows<T>(db: SqlDatabase, sql: string, params: unknown[] = []) {
  const statement = db.prepare(sql);
  const rows: T[] = [];
  try {
    statement.bind(params.map(normalizeParam));
    while (statement.step()) {
      rows.push(statement.getAsObject() as T);
    }
  } finally {
    statement.free();
  }
  return rows;
}

function selectOne<T>(db: SqlDatabase, sql: string, params: unknown[] = []) {
  const rows = selectRows<T>(db, sql, params);
  return rows[0] ?? null;
}

function selectValue(db: SqlDatabase, sql: string, params: unknown[] = []) {
  const rows = selectRows<Record<string, unknown>>(db, sql, params);
  const firstRow = rows[0];
  if (!firstRow) {
    return 0;
  }
  return Number(Object.values(firstRow)[0] ?? 0);
}

function run(db: SqlDatabase, sql: string, params: unknown[] = []) {
  db.run(sql, params.map(normalizeParam));
}

function columnExists(db: SqlDatabase, table: string, column: string) {
  return selectRows<{ name: string }>(db, `PRAGMA table_info(${table})`).some((row) => row.name === column);
}

function migrateExistingDatabase(db: SqlDatabase) {
  if (!columnExists(db, "companies", "source_group")) {
    run(db, "ALTER TABLE companies ADD COLUMN source_group TEXT");
  }
  if (!columnExists(db, "companies", "source_note")) {
    run(db, "ALTER TABLE companies ADD COLUMN source_note TEXT");
  }
  removeLegacyDemoActivityOnce(db);
}

function insertCompany(db: SqlDatabase, company: CompanyInput) {
  run(
    db,
    `INSERT INTO companies (
      id, name, normalized_name, category, priority, city_focus, role_lanes,
      website, careers_url, linkedin_url, status, fit_score, next_action, notes,
      source_group, source_note,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      company.id,
      company.name,
      normalizeName(company.name),
      company.category,
      company.priority,
      company.city_focus,
      company.role_lanes,
      company.website,
      company.careers_url,
      company.linkedin_url,
      company.status,
      company.fit_score,
      company.next_action,
      company.notes,
      company.source_group ?? "",
      company.source_note ?? "",
      nowIso(),
      nowIso()
    ]
  );
}

function seedIfEmpty(db: SqlDatabase) {
  const companyCount = selectValue(db, "SELECT COUNT(*) AS count FROM companies");
  if (companyCount > 0) {
    return;
  }

  const companies: CompanyInput[] = [
    {
      id: "comp_strive",
      name: "STRIVE Real Estate Group",
      category: "Brokerage / Investment Sales",
      priority: "A",
      city_focus: "DFW / National",
      role_lanes: "Investment Sales; Brokerage; Research Analyst",
      website: "",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 94,
      next_action: "Turn internship wins into a broker-facing story bank.",
      notes: "Anchor experience and strongest credibility source."
    },
    {
      id: "comp_cbre",
      name: "CBRE",
      category: "Brokerage / Investment Sales",
      priority: "A",
      city_focus: "DFW / National",
      role_lanes: "Industrial Investment Sales; Capital Markets; Research",
      website: "https://www.cbre.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 92,
      next_action: "Add two Dallas industrial contacts.",
      notes: "High-priority platform with broad Dallas CRE exposure."
    },
    {
      id: "comp_jll",
      name: "JLL",
      category: "Brokerage / Investment Sales",
      priority: "A",
      city_focus: "DFW / National",
      role_lanes: "Capital Markets; Industrial; Research",
      website: "https://www.us.jll.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 91,
      next_action: "Research Dallas capital markets teams and open analyst lanes.",
      notes: "Strong fit for finance-heavy CRE analyst roles."
    },
    {
      id: "comp_eastdil",
      name: "Eastdil Secured",
      category: "Capital Markets",
      priority: "A",
      city_focus: "National / Dallas",
      role_lanes: "Capital Markets; Debt & Structured Finance",
      website: "https://www.eastdilsecured.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 90,
      next_action: "Find analyst recruiting contact.",
      notes: "Prestige capital markets target."
    },
    {
      id: "comp_newmark",
      name: "Newmark",
      category: "Brokerage / Investment Sales",
      priority: "A",
      city_focus: "DFW / National",
      role_lanes: "Debt & Structured Finance; Investment Sales",
      website: "https://www.nmrk.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 88,
      next_action: "Research Dallas debt and industrial teams.",
      notes: "Good bridge between brokerage and capital markets."
    },
    {
      id: "comp_prologis",
      name: "Prologis",
      category: "Industrial",
      priority: "A",
      city_focus: "DFW / National",
      role_lanes: "Industrial; Asset Management; Acquisitions",
      website: "https://www.prologis.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 93,
      next_action: "Map Dallas industrial ownership thesis.",
      notes: "Best-in-class industrial owner/operator."
    },
    {
      id: "comp_hillwood",
      name: "Hillwood",
      category: "Development",
      priority: "A",
      city_focus: "DFW",
      role_lanes: "Development; Industrial; Land",
      website: "https://www.hillwood.com",
      careers_url: "",
      linkedin_url: "",
      status: "Researching",
      fit_score: 89,
      next_action: "Build AllianceTexas talking points.",
      notes: "DFW growth story and industrial development fit."
    },
    {
      id: "comp_crow",
      name: "Crow Holdings",
      category: "Private Equity",
      priority: "A",
      city_focus: "DFW / National",
      role_lanes: "Acquisitions; Asset Management; Investment Analyst",
      website: "https://www.crowholdings.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 88,
      next_action: "Research Dallas-based teams and recruiting paths.",
      notes: "Dallas-based investment manager with strong brand value."
    },
    {
      id: "comp_costar",
      name: "CoStar Group",
      category: "CRE Tech",
      priority: "A",
      city_focus: "DFW / National",
      role_lanes: "Research Analyst; CRE Data; Market Analytics",
      website: "https://www.costargroup.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 86,
      next_action: "Research CRE data and market analytics role requirements.",
      notes: "Best fit for MIS plus CRE research angle."
    },
    {
      id: "comp_crexi",
      name: "Crexi",
      category: "CRE Tech",
      priority: "B",
      city_focus: "National",
      role_lanes: "CRE Data; Product; Sales Analytics",
      website: "https://www.crexi.com",
      careers_url: "",
      linkedin_url: "",
      status: "Future Watchlist",
      fit_score: 78,
      next_action: "Watch for analyst or data-adjacent roles.",
      notes: "CRE tech platform target."
    },
    {
      id: "comp_berkadia",
      name: "Berkadia",
      category: "Capital Markets",
      priority: "A",
      city_focus: "DFW / National",
      role_lanes: "Mortgage Banking; Debt; Multifamily",
      website: "https://www.berkadia.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 87,
      next_action: "Research Dallas mortgage banking analysts.",
      notes: "Strong debt and multifamily platform."
    },
    {
      id: "comp_stream",
      name: "Stream Realty Partners",
      category: "Brokerage / Investment Sales",
      priority: "B",
      city_focus: "DFW",
      role_lanes: "Industrial; Leasing; Investment Sales",
      website: "https://streamrealty.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 82,
      next_action: "Research DFW teams and identify real contacts before outreach.",
      notes: "DFW-heavy platform with relationship value."
    },
    {
      id: "comp_hines",
      name: "Hines",
      category: "Development",
      priority: "B",
      city_focus: "Texas / National",
      role_lanes: "Development; Asset Management; Acquisitions",
      website: "https://www.hines.com",
      careers_url: "",
      linkedin_url: "",
      status: "Researching",
      fit_score: 80,
      next_action: "Identify Dallas analyst openings.",
      notes: "Institutional development and investment exposure."
    },
    {
      id: "comp_link",
      name: "Link Logistics",
      category: "Industrial",
      priority: "B",
      city_focus: "DFW / National",
      role_lanes: "Industrial; Asset Management; Acquisitions",
      website: "https://www.linklogistics.com",
      careers_url: "",
      linkedin_url: "",
      status: "Future Watchlist",
      fit_score: 79,
      next_action: "Add to industrial owner watchlist.",
      notes: "Large logistics real estate platform."
    },
    {
      id: "comp_green_street",
      name: "Green Street",
      category: "CRE Tech",
      priority: "B",
      city_focus: "National",
      role_lanes: "Research; Analytics; CRE Data",
      website: "https://www.greenstreet.com",
      careers_url: "",
      linkedin_url: "",
      status: "Future Watchlist",
      fit_score: 76,
      next_action: "Use as research/analytics backup lane.",
      notes: "Research-heavy CRE data brand."
    },
    {
      id: "comp_walker_dunlop",
      name: "Walker & Dunlop",
      category: "Capital Markets",
      priority: "B",
      city_focus: "DFW / National",
      role_lanes: "Debt; Multifamily; Capital Markets",
      website: "https://www.walkerdunlop.com",
      careers_url: "",
      linkedin_url: "",
      status: "Target",
      fit_score: 82,
      next_action: "Find mortgage banking analyst roles.",
      notes: "Debt and agency lending target."
    }
  ];

  for (const company of companies) {
    insertCompany(db, company);
  }
}

function seedSupportTablesIfEmpty(db: SqlDatabase) {
  if (selectValue(db, "SELECT COUNT(*) AS count FROM weekly_goals") === 0) {
    run(
      db,
      `INSERT INTO weekly_goals (
        id, week_start_date, week_end_date, new_contacts_goal, follow_ups_goal,
        coffee_chats_goal, applications_goal, companies_researched_goal,
        resume_updates_goal, stories_polished_goal, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        "week_current",
        dateOffset(-3),
        dateOffset(3),
        5,
        5,
        2,
        3,
        5,
        1,
        1,
        "Fresh start plan: choose target firms, add real contacts only after outreach, and create applications only for real roles.",
        nowIso(),
        nowIso()
      ]
    );
  }

  const defaultSettings: Record<string, string> = {
    obsidianVaultPath: "",
    backupFolder: "",
    defaultCityFocus: "DFW",
    defaultRoleLane: "Industrial Investment Sales"
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    if (selectValue(db, "SELECT COUNT(*) AS count FROM app_settings WHERE key = ?", [key]) === 0) {
      run(db, "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)", [key, value, nowIso()]);
    }
  }
}

function rowExists(db: SqlDatabase, table: string, id: string) {
  return selectValue(db, `SELECT COUNT(*) AS count FROM ${table} WHERE id = ?`, [id]) > 0;
}

const legacyDemoIds = {
  contacts: ["con_strive_broker", "con_ou_cbre", "con_jll_industrial", "con_eastdil_recruiter", "con_stream_contact", "con_crow_investments"],
  applications: ["app_jll_cm", "app_cbre_industrial", "app_costar_research", "app_hillwood_dev"],
  tasks: [
    "task_jll_followup",
    "task_cbre_referral",
    "task_strive_story",
    "task_prologis_research",
    "task_stream_checkin",
    "task_eastdil_contact",
    "task_hillwood_screen",
    "task_crow_story",
    "task_weekly_export_review"
  ],
  interactions: ["int_strive_chat", "int_ou_reply", "int_hillwood_screen"],
  resumeVersions: ["resume_industrial_sales", "resume_cre_data", "resume_capital_markets"],
  interviewStories: ["story_strive_research", "story_cre_database"]
};

function deleteByIds(db: SqlDatabase, table: string, ids: string[]) {
  for (const id of ids) {
    run(db, `DELETE FROM ${table} WHERE id = ?`, [id]);
  }
}

function normalizeFreshCompanyState(db: SqlDatabase) {
  const freshCompanies = [
    ["comp_jll", "Target", "Research Dallas capital markets teams and open analyst lanes."],
    ["comp_costar", "Target", "Research CRE data and market analytics role requirements."],
    ["comp_stream", "Target", "Research DFW teams and identify real contacts before outreach."],
    ["comp_crow", "Target", "Research Dallas-based teams and recruiting paths."]
  ];

  for (const [id, status, nextAction] of freshCompanies) {
    run(db, "UPDATE companies SET status = ?, next_action = ?, updated_at = ? WHERE id = ?", [status, nextAction, nowIso(), id]);
  }
}

function removeLegacyDemoActivity(db: SqlDatabase) {
  deleteByIds(db, "interactions", legacyDemoIds.interactions);
  deleteByIds(db, "tasks", legacyDemoIds.tasks);
  deleteByIds(db, "applications", legacyDemoIds.applications);
  deleteByIds(db, "contacts", legacyDemoIds.contacts);
  deleteByIds(db, "resume_versions", legacyDemoIds.resumeVersions);
  deleteByIds(db, "interview_stories", legacyDemoIds.interviewStories);
  normalizeFreshCompanyState(db);
}

function removeLegacyDemoActivityOnce(db: SqlDatabase) {
  if (readSetting(db, "freshStartDemoCleanupApplied") === "2026-06-12") {
    return;
  }
  removeLegacyDemoActivity(db);
  run(db, "INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)", [
    "freshStartDemoCleanupApplied",
    "2026-06-12",
    nowIso()
  ]);
}

function seedCanvasTargetUniverse(db: SqlDatabase) {
  for (const seed of canvasSeedCompanies) {
    const existing = selectOne<{ id: string; source_group: string | null; source_note: string | null }>(
      db,
      "SELECT id, source_group, source_note FROM companies WHERE normalized_name = ?",
      [normalizeName(seed.name)]
    );

    if (!existing) {
      insertCompany(db, {
        ...seed,
        website: "",
        careers_url: "",
        linkedin_url: ""
      });
      continue;
    }

    if (!existing.source_group && !existing.source_note) {
      run(
        db,
        "UPDATE companies SET source_group = ?, source_note = ?, updated_at = ? WHERE id = ?",
        [seed.source_group, seed.source_note, nowIso(), existing.id]
      );
    }
  }

  for (const seed of canvasSeedRoleTargets) {
    const existing = selectOne<{ id: string }>(db, "SELECT id FROM role_targets WHERE normalized_title = ?", [normalizeTitle(seed.title)]);
    if (existing) {
      continue;
    }
    run(
      db,
      `INSERT INTO role_targets (
        id, title, normalized_title, lane, priority, status, target_company_id,
        notes, source_group, source_note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        seed.id,
        seed.title,
        normalizeTitle(seed.title),
        seed.lane,
        seed.priority,
        seed.status,
        seed.target_company_id,
        seed.notes,
        seed.source_group,
        seed.source_note,
        nowIso(),
        nowIso()
      ]
    );
  }
}

const companySelect = `
  SELECT
    companies.id,
    companies.name,
    companies.category,
    companies.priority,
    COALESCE(companies.city_focus, '') AS city_focus,
    COALESCE(companies.role_lanes, '') AS role_lanes,
    COALESCE(companies.website, '') AS website,
    COALESCE(companies.careers_url, '') AS careers_url,
    COALESCE(companies.linkedin_url, '') AS linkedin_url,
    companies.status,
    COALESCE(companies.fit_score, 0) AS fit_score,
    COALESCE(companies.next_action, '') AS next_action,
    COALESCE(companies.notes, '') AS notes,
    COALESCE(companies.source_group, '') AS source_group,
    COALESCE(companies.source_note, '') AS source_note,
    (SELECT COUNT(*) FROM contacts WHERE contacts.company_id = companies.id) AS contactsCount,
    (SELECT COUNT(*) FROM applications WHERE applications.company_id = companies.id) AS applicationsCount,
    (SELECT COUNT(*) FROM tasks WHERE tasks.linked_company_id = companies.id AND tasks.status = 'Open') AS openTasksCount,
    (SELECT COUNT(*) FROM interactions WHERE interactions.company_id = companies.id) AS interactionsCount
  FROM companies
`;

function companyOrderSql() {
  return `
    ORDER BY
      CASE companies.priority
        WHEN 'A' THEN 1
        WHEN 'B' THEN 2
        WHEN 'C' THEN 3
        ELSE 4
      END,
      companies.fit_score DESC,
      companies.name ASC`;
}

function getCompanyById(db: SqlDatabase, id: string) {
  const company = selectOne<CompanyRow>(db, `${companySelect} WHERE companies.id = ?`, [id]);
  if (!company) {
    throw new Error("Company was not found.");
  }
  return company;
}

export async function listCompanies() {
  const db = await ensureDatabase();
  return selectRows<CompanyRow>(db, `${companySelect} ${companyOrderSql()}`);
}

export async function createCompany(payload: EntityPayload) {
  const db = await ensureDatabase();
  const company = {
    id: createId("comp"),
    name: requireText(payload, "name", "Company name"),
    category: readText(payload, "category", "Uncategorized"),
    priority: readText(payload, "priority", "Watchlist"),
    city_focus: readText(payload, "city_focus", ""),
    role_lanes: readText(payload, "role_lanes", ""),
    website: readText(payload, "website", ""),
    careers_url: readText(payload, "careers_url", ""),
    linkedin_url: readText(payload, "linkedin_url", ""),
    status: readText(payload, "status", "Not Researched"),
    fit_score: readInteger(payload, "fit_score", 0, 0, 100),
    next_action: readText(payload, "next_action", ""),
    notes: readText(payload, "notes", ""),
    source_group: readText(payload, "source_group", ""),
    source_note: readText(payload, "source_note", "")
  };
  insertCompany(db, company);
  saveDatabase();
  return getCompanyById(db, company.id);
}

export async function updateCompany(id: string, payload: EntityPayload) {
  const db = await ensureDatabase();
  getCompanyById(db, id);
  run(
    db,
    `UPDATE companies SET
      name = ?,
      normalized_name = ?,
      category = ?,
      priority = ?,
      city_focus = ?,
      role_lanes = ?,
      website = ?,
      careers_url = ?,
      linkedin_url = ?,
      status = ?,
      fit_score = ?,
      next_action = ?,
      notes = ?,
      source_group = ?,
      source_note = ?,
      updated_at = ?
    WHERE id = ?`,
    [
      requireText(payload, "name", "Company name"),
      normalizeName(requireText(payload, "name", "Company name")),
      readText(payload, "category", "Uncategorized"),
      readText(payload, "priority", "Watchlist"),
      readText(payload, "city_focus", ""),
      readText(payload, "role_lanes", ""),
      readText(payload, "website", ""),
      readText(payload, "careers_url", ""),
      readText(payload, "linkedin_url", ""),
      readText(payload, "status", "Not Researched"),
      readInteger(payload, "fit_score", 0, 0, 100),
      readText(payload, "next_action", ""),
      readText(payload, "notes", ""),
      readText(payload, "source_group", ""),
      readText(payload, "source_note", ""),
      nowIso(),
      id
    ]
  );
  saveDatabase();
  return getCompanyById(db, id);
}

export async function deleteCompany(id: string) {
  const db = await ensureDatabase();
  const linkedCount =
    selectValue(db, "SELECT COUNT(*) AS count FROM contacts WHERE company_id = ?", [id]) +
    selectValue(db, "SELECT COUNT(*) AS count FROM applications WHERE company_id = ?", [id]) +
    selectValue(db, "SELECT COUNT(*) AS count FROM role_targets WHERE target_company_id = ?", [id]) +
    selectValue(db, "SELECT COUNT(*) AS count FROM tasks WHERE linked_company_id = ?", [id]) +
    selectValue(db, "SELECT COUNT(*) AS count FROM interactions WHERE company_id = ?", [id]);
  if (linkedCount > 0) {
    throw new Error("Company has linked contacts, applications, role targets, tasks, or interactions. Remove or reassign links first.");
  }
  run(db, "DELETE FROM companies WHERE id = ?", [id]);
  saveDatabase();
  return { ok: true as const };
}

function roleTargetSelect() {
  return `
    SELECT
      role_targets.id,
      role_targets.title,
      role_targets.lane,
      role_targets.priority,
      role_targets.status,
      role_targets.target_company_id,
      COALESCE(companies.name, '') AS targetCompanyName,
      COALESCE(role_targets.notes, '') AS notes,
      COALESCE(role_targets.source_group, '') AS source_group,
      COALESCE(role_targets.source_note, '') AS source_note,
      role_targets.created_at,
      role_targets.updated_at
    FROM role_targets
    LEFT JOIN companies ON companies.id = role_targets.target_company_id`;
}

function roleTargetOrderSql() {
  return `
    ORDER BY
      CASE role_targets.priority WHEN 'A' THEN 0 WHEN 'B' THEN 1 WHEN 'C' THEN 2 ELSE 3 END,
      CASE role_targets.status WHEN 'Target' THEN 0 WHEN 'Researching' THEN 1 WHEN 'Applied' THEN 2 WHEN 'Paused' THEN 3 ELSE 4 END,
      role_targets.title ASC`;
}

function getRoleTargetById(db: SqlDatabase, id: string) {
  const roleTarget = selectOne<RoleTargetRow>(db, `${roleTargetSelect()} WHERE role_targets.id = ?`, [id]);
  if (!roleTarget) {
    throw new Error("Role target was not found.");
  }
  return roleTarget;
}

export async function listRoleTargets() {
  const db = await ensureDatabase();
  return selectRows<RoleTargetRow>(db, `${roleTargetSelect()} ${roleTargetOrderSql()}`);
}

export async function createRoleTarget(payload: EntityPayload) {
  const db = await ensureDatabase();
  const companyId = readOptionalText(payload, "target_company_id");
  assertKnownId(db, "companies", companyId, "Company");
  const title = requireText(payload, "title", "Role target title");
  const id = createId("role");
  run(
    db,
    `INSERT INTO role_targets (
      id, title, normalized_title, lane, priority, status, target_company_id,
      notes, source_group, source_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      title,
      normalizeTitle(title),
      readText(payload, "lane", "CRE"),
      readText(payload, "priority", "B"),
      readText(payload, "status", "Target"),
      companyId,
      readText(payload, "notes", ""),
      readText(payload, "source_group", ""),
      readText(payload, "source_note", ""),
      nowIso(),
      nowIso()
    ]
  );
  saveDatabase();
  return getRoleTargetById(db, id);
}

export async function updateRoleTarget(id: string, payload: EntityPayload) {
  const db = await ensureDatabase();
  getRoleTargetById(db, id);
  const companyId = readOptionalText(payload, "target_company_id");
  const title = requireText(payload, "title", "Role target title");
  assertKnownId(db, "companies", companyId, "Company");
  run(
    db,
    `UPDATE role_targets SET
      title = ?,
      normalized_title = ?,
      lane = ?,
      priority = ?,
      status = ?,
      target_company_id = ?,
      notes = ?,
      source_group = ?,
      source_note = ?,
      updated_at = ?
    WHERE id = ?`,
    [
      title,
      normalizeTitle(title),
      readText(payload, "lane", "CRE"),
      readText(payload, "priority", "B"),
      readText(payload, "status", "Target"),
      companyId,
      readText(payload, "notes", ""),
      readText(payload, "source_group", ""),
      readText(payload, "source_note", ""),
      nowIso(),
      id
    ]
  );
  saveDatabase();
  return getRoleTargetById(db, id);
}

export async function deleteRoleTarget(id: string) {
  const db = await ensureDatabase();
  run(db, "DELETE FROM role_targets WHERE id = ?", [id]);
  saveDatabase();
  return { ok: true as const };
}

function contactSelect() {
  return `
    SELECT
      contacts.id,
      contacts.company_id,
      COALESCE(companies.name, 'Unassigned') AS companyName,
      contacts.name,
      COALESCE(contacts.title, '') AS title,
      COALESCE(contacts.email, '') AS email,
      COALESCE(contacts.phone, '') AS phone,
      COALESCE(contacts.linkedin_url, '') AS linkedin_url,
      contacts.relationship_type,
      contacts.warmth_score,
      COALESCE(contacts.referral_potential, 1) AS referral_potential,
      contacts.last_touch_date,
      contacts.next_touch_date,
      COALESCE(contacts.notes, '') AS notes,
      (SELECT COUNT(*) FROM tasks WHERE tasks.linked_contact_id = contacts.id AND tasks.status = 'Open') AS openTasksCount,
      (SELECT COUNT(*) FROM interactions WHERE interactions.contact_id = contacts.id) AS interactionsCount
    FROM contacts
    LEFT JOIN companies ON companies.id = contacts.company_id`;
}

function getContactById(db: SqlDatabase, id: string) {
  const contact = selectOne<ContactRow>(db, `${contactSelect()} WHERE contacts.id = ?`, [id]);
  if (!contact) {
    throw new Error("Contact was not found.");
  }
  return contact;
}

export async function listContacts() {
  const db = await ensureDatabase();
  return selectRows<ContactRow>(
    db,
    `${contactSelect()}
    ORDER BY contacts.warmth_score DESC, contacts.next_touch_date ASC, contacts.name ASC`
  );
}

export async function createContact(payload: EntityPayload) {
  const db = await ensureDatabase();
  const companyId = readOptionalText(payload, "company_id");
  assertKnownId(db, "companies", companyId, "Company");
  const id = createId("con");
  run(
    db,
    `INSERT INTO contacts (
      id, company_id, name, title, email, phone, linkedin_url, relationship_type,
      warmth_score, referral_potential, last_touch_date, next_touch_date, notes,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      companyId,
      requireText(payload, "name", "Contact name"),
      readText(payload, "title", ""),
      readText(payload, "email", ""),
      readText(payload, "phone", ""),
      readText(payload, "linkedin_url", ""),
      readText(payload, "relationship_type", "Cold Outreach"),
      readInteger(payload, "warmth_score", 1, 1, 5),
      readInteger(payload, "referral_potential", 1, 1, 5),
      readOptionalText(payload, "last_touch_date"),
      readOptionalText(payload, "next_touch_date"),
      readText(payload, "notes", ""),
      nowIso(),
      nowIso()
    ]
  );
  saveDatabase();
  return getContactById(db, id);
}

export async function updateContact(id: string, payload: EntityPayload) {
  const db = await ensureDatabase();
  getContactById(db, id);
  const companyId = readOptionalText(payload, "company_id");
  assertKnownId(db, "companies", companyId, "Company");
  run(
    db,
    `UPDATE contacts SET
      company_id = ?, name = ?, title = ?, email = ?, phone = ?, linkedin_url = ?,
      relationship_type = ?, warmth_score = ?, referral_potential = ?,
      last_touch_date = ?, next_touch_date = ?, notes = ?, updated_at = ?
    WHERE id = ?`,
    [
      companyId,
      requireText(payload, "name", "Contact name"),
      readText(payload, "title", ""),
      readText(payload, "email", ""),
      readText(payload, "phone", ""),
      readText(payload, "linkedin_url", ""),
      readText(payload, "relationship_type", "Cold Outreach"),
      readInteger(payload, "warmth_score", 1, 1, 5),
      readInteger(payload, "referral_potential", 1, 1, 5),
      readOptionalText(payload, "last_touch_date"),
      readOptionalText(payload, "next_touch_date"),
      readText(payload, "notes", ""),
      nowIso(),
      id
    ]
  );
  saveDatabase();
  return getContactById(db, id);
}

export async function deleteContact(id: string) {
  const db = await ensureDatabase();
  run(db, "UPDATE applications SET referral_contact_id = NULL, updated_at = ? WHERE referral_contact_id = ?", [nowIso(), id]);
  run(db, "UPDATE tasks SET linked_contact_id = NULL, updated_at = ? WHERE linked_contact_id = ?", [nowIso(), id]);
  run(db, "UPDATE interactions SET contact_id = NULL WHERE contact_id = ?", [id]);
  run(db, "DELETE FROM contacts WHERE id = ?", [id]);
  saveDatabase();
  return { ok: true as const };
}

function applicationSelect() {
  return `
    SELECT
      applications.id,
      applications.company_id,
      companies.name AS companyName,
      applications.role_title,
      COALESCE(applications.location, '') AS location,
      applications.role_lane,
      COALESCE(applications.application_url, '') AS application_url,
      applications.status,
      applications.date_applied,
      applications.next_follow_up_date,
      applications.referral_contact_id,
      COALESCE(contacts.name, '') AS referralContactName,
      COALESCE(applications.probability_score, 0) AS probability_score,
      COALESCE(applications.notes, '') AS notes,
      (SELECT COUNT(*) FROM tasks WHERE tasks.linked_application_id = applications.id AND tasks.status = 'Open') AS openTasksCount,
      (SELECT COUNT(*) FROM interactions WHERE interactions.application_id = applications.id) AS interactionsCount
    FROM applications
    JOIN companies ON companies.id = applications.company_id
    LEFT JOIN contacts ON contacts.id = applications.referral_contact_id`;
}

function getApplicationById(db: SqlDatabase, id: string) {
  const application = selectOne<ApplicationRow>(db, `${applicationSelect()} WHERE applications.id = ?`, [id]);
  if (!application) {
    throw new Error("Application was not found.");
  }
  return application;
}

export async function listApplications() {
  const db = await ensureDatabase();
  return selectRows<ApplicationRow>(
    db,
    `${applicationSelect()}
    ORDER BY
      CASE applications.status
        WHEN 'Offer' THEN 0
        WHEN 'Final Round' THEN 1
        WHEN 'Second Round' THEN 2
        WHEN 'First Round' THEN 3
        WHEN 'Phone Screen' THEN 4
        WHEN 'Follow-Up Needed' THEN 5
        WHEN 'Applied' THEN 6
        WHEN 'Need Referral' THEN 7
        WHEN 'Saved' THEN 8
        ELSE 9
      END,
      applications.next_follow_up_date ASC`
  );
}

export async function createApplication(payload: EntityPayload) {
  const db = await ensureDatabase();
  const companyId = requireText(payload, "company_id", "Company");
  const referralContactId = readOptionalText(payload, "referral_contact_id");
  assertKnownId(db, "companies", companyId, "Company");
  assertKnownId(db, "contacts", referralContactId, "Referral contact");
  const id = createId("app");
  run(
    db,
    `INSERT INTO applications (
      id, company_id, role_title, location, role_lane, application_url, status,
      date_applied, next_follow_up_date, referral_contact_id,
      probability_score, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      companyId,
      requireText(payload, "role_title", "Role title"),
      readText(payload, "location", ""),
      readText(payload, "role_lane", "CRE"),
      readText(payload, "application_url", ""),
      readText(payload, "status", "Saved"),
      readOptionalText(payload, "date_applied"),
      readOptionalText(payload, "next_follow_up_date"),
      referralContactId,
      readInteger(payload, "probability_score", 0, 0, 100),
      readText(payload, "notes", ""),
      nowIso(),
      nowIso()
    ]
  );
  saveDatabase();
  return getApplicationById(db, id);
}

export async function updateApplication(id: string, payload: EntityPayload) {
  const db = await ensureDatabase();
  getApplicationById(db, id);
  const companyId = requireText(payload, "company_id", "Company");
  const referralContactId = readOptionalText(payload, "referral_contact_id");
  assertKnownId(db, "companies", companyId, "Company");
  assertKnownId(db, "contacts", referralContactId, "Referral contact");
  run(
    db,
    `UPDATE applications SET
      company_id = ?, role_title = ?, location = ?, role_lane = ?, application_url = ?,
      status = ?, date_applied = ?, next_follow_up_date = ?, referral_contact_id = ?,
      probability_score = ?, notes = ?, updated_at = ?
    WHERE id = ?`,
    [
      companyId,
      requireText(payload, "role_title", "Role title"),
      readText(payload, "location", ""),
      readText(payload, "role_lane", "CRE"),
      readText(payload, "application_url", ""),
      readText(payload, "status", "Saved"),
      readOptionalText(payload, "date_applied"),
      readOptionalText(payload, "next_follow_up_date"),
      referralContactId,
      readInteger(payload, "probability_score", 0, 0, 100),
      readText(payload, "notes", ""),
      nowIso(),
      id
    ]
  );
  saveDatabase();
  return getApplicationById(db, id);
}

export async function deleteApplication(id: string) {
  const db = await ensureDatabase();
  run(db, "UPDATE tasks SET linked_application_id = NULL, updated_at = ? WHERE linked_application_id = ?", [nowIso(), id]);
  run(db, "UPDATE interactions SET application_id = NULL WHERE application_id = ?", [id]);
  run(db, "DELETE FROM applications WHERE id = ?", [id]);
  saveDatabase();
  return { ok: true as const };
}

function taskSelect() {
  return `
    SELECT
      tasks.id,
      tasks.title,
      tasks.task_type,
      tasks.due_date,
      tasks.priority,
      tasks.status,
      tasks.linked_company_id,
      tasks.linked_contact_id,
      tasks.linked_application_id,
      COALESCE(companies.name, '') AS linkedCompanyName,
      COALESCE(contacts.name, '') AS linkedContactName,
      COALESCE(applications.role_title, '') AS linkedApplicationTitle,
      tasks.completed_at,
      tasks.source,
      COALESCE(tasks.notes, '') AS notes
    FROM tasks
    LEFT JOIN companies ON companies.id = tasks.linked_company_id
    LEFT JOIN contacts ON contacts.id = tasks.linked_contact_id
    LEFT JOIN applications ON applications.id = tasks.linked_application_id`;
}

function getTaskById(db: SqlDatabase, id: string) {
  const task = selectOne<TaskRow>(db, `${taskSelect()} WHERE tasks.id = ?`, [id]);
  if (!task) {
    throw new Error("Task was not found.");
  }
  return task;
}

export async function listTasks() {
  const db = await ensureDatabase();
  const today = todayIso();
  return selectRows<TaskRow>(
    db,
    `${taskSelect()}
    ORDER BY
      CASE tasks.status WHEN 'Open' THEN 0 WHEN 'Snoozed' THEN 1 WHEN 'Done' THEN 2 ELSE 3 END,
      CASE
        WHEN tasks.due_date < ? THEN 0
        WHEN tasks.due_date = ? THEN 1
        WHEN tasks.due_date IS NULL THEN 3
        ELSE 2
      END,
      CASE tasks.priority WHEN 'Critical' THEN 0 WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
      tasks.due_date ASC`,
    [today, today]
  );
}

export async function createTask(payload: EntityPayload) {
  const db = await ensureDatabase();
  const companyId = readOptionalText(payload, "linked_company_id");
  const contactId = readOptionalText(payload, "linked_contact_id");
  const applicationId = readOptionalText(payload, "linked_application_id");
  assertKnownId(db, "companies", companyId, "Company");
  assertKnownId(db, "contacts", contactId, "Contact");
  assertKnownId(db, "applications", applicationId, "Application");
  const id = createId("task");
  run(
    db,
    `INSERT INTO tasks (
      id, title, task_type, due_date, priority, status,
      linked_company_id, linked_contact_id, linked_application_id,
      completed_at, source, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      requireText(payload, "title", "Task title"),
      readText(payload, "task_type", "General"),
      readOptionalText(payload, "due_date"),
      readText(payload, "priority", "Medium"),
      readText(payload, "status", "Open"),
      companyId,
      contactId,
      applicationId,
      readText(payload, "status", "Open") === "Done" ? nowIso() : null,
      readText(payload, "source", "manual"),
      readText(payload, "notes", ""),
      nowIso(),
      nowIso()
    ]
  );
  saveDatabase();
  return getTaskById(db, id);
}

export async function updateTask(id: string, payload: EntityPayload) {
  const db = await ensureDatabase();
  getTaskById(db, id);
  const companyId = readOptionalText(payload, "linked_company_id");
  const contactId = readOptionalText(payload, "linked_contact_id");
  const applicationId = readOptionalText(payload, "linked_application_id");
  const status = readText(payload, "status", "Open");
  assertKnownId(db, "companies", companyId, "Company");
  assertKnownId(db, "contacts", contactId, "Contact");
  assertKnownId(db, "applications", applicationId, "Application");
  run(
    db,
    `UPDATE tasks SET
      title = ?, task_type = ?, due_date = ?, priority = ?, status = ?,
      linked_company_id = ?, linked_contact_id = ?, linked_application_id = ?,
      completed_at = CASE WHEN ? = 'Done' AND completed_at IS NULL THEN ? WHEN ? != 'Done' THEN NULL ELSE completed_at END,
      notes = ?, updated_at = ?
    WHERE id = ?`,
    [
      requireText(payload, "title", "Task title"),
      readText(payload, "task_type", "General"),
      readOptionalText(payload, "due_date"),
      readText(payload, "priority", "Medium"),
      status,
      companyId,
      contactId,
      applicationId,
      status,
      nowIso(),
      status,
      readText(payload, "notes", ""),
      nowIso(),
      id
    ]
  );
  saveDatabase();
  return getTaskById(db, id);
}

export async function deleteTask(id: string) {
  const db = await ensureDatabase();
  run(db, "DELETE FROM tasks WHERE id = ?", [id]);
  saveDatabase();
  return { ok: true as const };
}

function interactionSelect() {
  return `
    SELECT
      interactions.id,
      interactions.contact_id,
      interactions.company_id,
      interactions.application_id,
      COALESCE(contacts.name, '') AS contactName,
      COALESCE(companies.name, '') AS companyName,
      COALESCE(applications.role_title, '') AS applicationTitle,
      interactions.interaction_type,
      interactions.date,
      interactions.summary,
      COALESCE(interactions.next_step, '') AS next_step,
      interactions.follow_up_date,
      interactions.created_at
    FROM interactions
    LEFT JOIN contacts ON contacts.id = interactions.contact_id
    LEFT JOIN companies ON companies.id = interactions.company_id
    LEFT JOIN applications ON applications.id = interactions.application_id`;
}

function getInteractionById(db: SqlDatabase, id: string) {
  const interaction = selectOne<InteractionRow>(db, `${interactionSelect()} WHERE interactions.id = ?`, [id]);
  if (!interaction) {
    throw new Error("Interaction was not found.");
  }
  return interaction;
}

export async function listInteractions() {
  const db = await ensureDatabase();
  return selectRows<InteractionRow>(db, `${interactionSelect()} ORDER BY interactions.date DESC, interactions.created_at DESC`);
}

export async function createInteraction(payload: EntityPayload) {
  const db = await ensureDatabase();
  const contactId = readOptionalText(payload, "contact_id");
  const companyId = readOptionalText(payload, "company_id");
  const applicationId = readOptionalText(payload, "application_id");
  assertKnownId(db, "contacts", contactId, "Contact");
  assertKnownId(db, "companies", companyId, "Company");
  assertKnownId(db, "applications", applicationId, "Application");
  const id = createId("int");
  const date = readOptionalText(payload, "date") ?? todayIso();
  const followUpDate = readOptionalText(payload, "follow_up_date");
  run(
    db,
    `INSERT INTO interactions (
      id, contact_id, company_id, application_id, interaction_type,
      date, summary, next_step, follow_up_date, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      contactId,
      companyId,
      applicationId,
      readText(payload, "interaction_type", "Email"),
      date,
      requireText(payload, "summary", "Interaction summary"),
      readText(payload, "next_step", ""),
      followUpDate,
      nowIso()
    ]
  );
  if (contactId) {
    run(db, "UPDATE contacts SET last_touch_date = ?, next_touch_date = COALESCE(?, next_touch_date), updated_at = ? WHERE id = ?", [
      date,
      followUpDate,
      nowIso(),
      contactId
    ]);
  }
  if (followUpDate) {
    run(
      db,
      `INSERT INTO tasks (
        id, title, task_type, due_date, priority, status, linked_company_id,
        linked_contact_id, linked_application_id, completed_at, source, notes,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        createId("task"),
        readText(payload, "next_step", "") || `Follow up after ${readText(payload, "interaction_type", "interaction")}`,
        "Relationship Follow-Up",
        followUpDate,
        "Medium",
        "Open",
        companyId,
        contactId,
        applicationId,
        null,
        "interaction",
        `Created from interaction: ${requireText(payload, "summary", "Interaction summary")}`,
        nowIso(),
        nowIso()
      ]
    );
  }
  saveDatabase();
  return getInteractionById(db, id);
}

export async function updateInteraction(id: string, payload: EntityPayload) {
  const db = await ensureDatabase();
  getInteractionById(db, id);
  const contactId = readOptionalText(payload, "contact_id");
  const companyId = readOptionalText(payload, "company_id");
  const applicationId = readOptionalText(payload, "application_id");
  assertKnownId(db, "contacts", contactId, "Contact");
  assertKnownId(db, "companies", companyId, "Company");
  assertKnownId(db, "applications", applicationId, "Application");
  run(
    db,
    `UPDATE interactions SET
      contact_id = ?, company_id = ?, application_id = ?, interaction_type = ?,
      date = ?, summary = ?, next_step = ?, follow_up_date = ?
    WHERE id = ?`,
    [
      contactId,
      companyId,
      applicationId,
      readText(payload, "interaction_type", "Email"),
      readOptionalText(payload, "date") ?? todayIso(),
      requireText(payload, "summary", "Interaction summary"),
      readText(payload, "next_step", ""),
      readOptionalText(payload, "follow_up_date"),
      id
    ]
  );
  saveDatabase();
  return getInteractionById(db, id);
}

export async function deleteInteraction(id: string) {
  const db = await ensureDatabase();
  run(db, "DELETE FROM interactions WHERE id = ?", [id]);
  saveDatabase();
  return { ok: true as const };
}

export async function listResumeVersions() {
  const db = await ensureDatabase();
  return selectRows(db, "SELECT id, name, COALESCE(target_lane, '') AS target_lane, COALESCE(file_path, '') AS file_path, COALESCE(notes, '') AS notes FROM resume_versions ORDER BY name ASC");
}

export async function listInterviewStories() {
  const db = await ensureDatabase();
  return selectRows(
    db,
    `SELECT
      id, title, COALESCE(skill_shown, '') AS skill_shown, COALESCE(situation, '') AS situation,
      COALESCE(task, '') AS task, COALESCE(action, '') AS action, COALESCE(result, '') AS result,
      COALESCE(best_used_for, '') AS best_used_for
    FROM interview_stories
    ORDER BY title ASC`
  );
}

function readSetting(db: SqlDatabase, key: string) {
  const row = selectOne<{ value: string }>(db, "SELECT value FROM app_settings WHERE key = ?", [key]);
  return row?.value ?? "";
}

function clearActivityTables(db: SqlDatabase) {
  run(db, "DELETE FROM interactions");
  run(db, "DELETE FROM tasks");
  run(db, "DELETE FROM applications");
  run(db, "DELETE FROM contacts");
  run(db, "DELETE FROM resume_versions");
  run(db, "DELETE FROM interview_stories");
  run(db, "DELETE FROM weekly_goals");
}

export async function clearAllUserActivity() {
  const db = await ensureDatabase();
  clearActivityTables(db);
  normalizeFreshCompanyState(db);
  saveDatabase();
  return getDatabaseHealth();
}

export async function resetFreshStart() {
  const db = await ensureDatabase();
  clearActivityTables(db);
  normalizeFreshCompanyState(db);
  seedIfEmpty(db);
  seedCanvasTargetUniverse(db);
  seedSupportTablesIfEmpty(db);
  run(db, "INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)", [
    "freshStartDemoCleanupApplied",
    "2026-06-12",
    nowIso()
  ]);
  saveDatabase();
  return getDatabaseHealth();
}

export async function getSettingsSnapshot() {
  const db = await ensureDatabase();
  return {
    databasePath: getDbPath(),
    obsidianVaultPath: readSetting(db, "obsidianVaultPath"),
    backupFolder: readSetting(db, "backupFolder"),
    defaultCityFocus: readSetting(db, "defaultCityFocus") || "DFW",
    defaultRoleLane: readSetting(db, "defaultRoleLane") || "Industrial Investment Sales"
  };
}

export async function updateSettings(payload: EntityPayload) {
  const db = await ensureDatabase();
  for (const key of ["obsidianVaultPath", "backupFolder", "defaultCityFocus", "defaultRoleLane"]) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      run(db, "INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)", [
        key,
        readText(payload, key, ""),
        nowIso()
      ]);
    }
  }
  saveDatabase();
  return getSettingsSnapshot();
}

export async function getWeeklyPlan() {
  const db = await ensureDatabase();
  const goal = selectOne<{
    week_start_date: string;
    week_end_date: string;
    new_contacts_goal: number;
    follow_ups_goal: number;
    coffee_chats_goal: number;
    applications_goal: number;
    companies_researched_goal: number;
    resume_updates_goal: number;
    stories_polished_goal: number;
    notes: string;
  }>(
    db,
    "SELECT * FROM weekly_goals ORDER BY week_start_date DESC LIMIT 1"
  );
  const weekStart = goal?.week_start_date ?? dateOffset(-3);
  const weekEnd = goal?.week_end_date ?? dateOffset(3);
  const between = [weekStart, weekEnd];
  return {
    week_start_date: weekStart,
    week_end_date: weekEnd,
    notes: goal?.notes ?? "",
    goals: [
      {
        label: "New contacts",
        goal: goal?.new_contacts_goal ?? 5,
        actual: selectValue(db, "SELECT COUNT(*) AS count FROM contacts WHERE date(created_at) BETWEEN ? AND ?", between),
        tone: "blue"
      },
      {
        label: "Follow-ups done",
        goal: goal?.follow_ups_goal ?? 5,
        actual: selectValue(db, "SELECT COUNT(*) AS count FROM tasks WHERE status = 'Done' AND date(updated_at) BETWEEN ? AND ?", between),
        tone: "green"
      },
      {
        label: "Coffee chats",
        goal: goal?.coffee_chats_goal ?? 2,
        actual: selectValue(db, "SELECT COUNT(*) AS count FROM interactions WHERE interaction_type IN ('Coffee Chat', 'Meeting', 'Call') AND date(date) BETWEEN ? AND ?", between),
        tone: "purple"
      },
      {
        label: "Applications submitted",
        goal: goal?.applications_goal ?? 3,
        actual: selectValue(db, "SELECT COUNT(*) AS count FROM applications WHERE date(date_applied) BETWEEN ? AND ?", between),
        tone: "gold"
      },
      {
        label: "Companies researched",
        goal: goal?.companies_researched_goal ?? 5,
        actual: selectValue(db, "SELECT COUNT(*) AS count FROM companies WHERE status IN ('Researching', 'Target', 'Networked', 'Applied', 'Interviewing')"),
        tone: "blue"
      },
      {
        label: "Resume updates",
        goal: goal?.resume_updates_goal ?? 1,
        actual: selectValue(db, "SELECT COUNT(*) AS count FROM resume_versions WHERE date(updated_at) BETWEEN ? AND ?", between),
        tone: "green"
      },
      {
        label: "Stories polished",
        goal: goal?.stories_polished_goal ?? 1,
        actual: selectValue(db, "SELECT COUNT(*) AS count FROM interview_stories WHERE date(updated_at) BETWEEN ? AND ?", between),
        tone: "gold"
      }
    ]
  };
}

export async function getDatabaseHealth() {
  const db = await ensureDatabase();
  return {
    ok: true,
    databasePath: getDbPath(),
    companyCount: selectValue(db, "SELECT COUNT(*) AS count FROM companies"),
    contactCount: selectValue(db, "SELECT COUNT(*) AS count FROM contacts"),
    applicationCount: selectValue(db, "SELECT COUNT(*) AS count FROM applications"),
    taskCount: selectValue(db, "SELECT COUNT(*) AS count FROM tasks"),
    roleTargetCount: selectValue(db, "SELECT COUNT(*) AS count FROM role_targets")
  };
}

export async function getDataSnapshot() {
  const [companies, roleTargets, contacts, applications, tasks, interactions, resumeVersions, interviewStories, weeklyPlan, settings] =
    await Promise.all([
      listCompanies(),
      listRoleTargets(),
      listContacts(),
      listApplications(),
      listTasks(),
      listInteractions(),
      listResumeVersions(),
      listInterviewStories(),
      getWeeklyPlan(),
      getSettingsSnapshot()
    ]);
  return {
    companies,
    roleTargets,
    contacts,
    applications,
    tasks,
    interactions,
    resumeVersions,
    interviewStories,
    weeklyPlan,
    settings
  };
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const db = await ensureDatabase();
  const today = todayIso();
  const activeStatuses = ["Saved", "Need Referral", "Applied", "Follow-Up Needed", "Phone Screen", "First Round", "Second Round", "Final Round"];
  const activeStatusPlaceholders = activeStatuses.map(() => "?").join(", ");

  const careerMoves = selectRows<DashboardSummary["careerMoves"][number]>(
    db,
    `SELECT
      tasks.id,
      tasks.title,
      tasks.priority,
      tasks.due_date AS dueDate,
      COALESCE(companies.name, contacts.name, applications.role_title, 'PostGradOS') AS linkedEntity,
      tasks.task_type AS kind
    FROM tasks
    LEFT JOIN companies ON companies.id = tasks.linked_company_id
    LEFT JOIN contacts ON contacts.id = tasks.linked_contact_id
    LEFT JOIN applications ON applications.id = tasks.linked_application_id
    WHERE tasks.status = 'Open'
    ORDER BY
      CASE
        WHEN tasks.due_date < ? THEN 0
        WHEN tasks.due_date = ? THEN 1
        WHEN tasks.due_date IS NULL THEN 3
        ELSE 2
      END,
      CASE tasks.priority
        WHEN 'Critical' THEN 0
        WHEN 'High' THEN 1
        WHEN 'Medium' THEN 2
        ELSE 3
      END,
      tasks.due_date ASC
    LIMIT 6`,
    [today, today]
  );

  const pipeline = selectRows<DashboardSummary["pipeline"][number]>(
    db,
    `SELECT status, COUNT(*) AS count
    FROM applications
    GROUP BY status
    ORDER BY
      CASE status
        WHEN 'Saved' THEN 1
        WHEN 'Need Referral' THEN 2
        WHEN 'Applied' THEN 3
        WHEN 'Follow-Up Needed' THEN 4
        WHEN 'Phone Screen' THEN 5
        WHEN 'First Round' THEN 6
        WHEN 'Second Round' THEN 7
        WHEN 'Final Round' THEN 8
        WHEN 'Offer' THEN 9
        ELSE 10
      END`
  );

  const followUps = selectRows<DashboardSummary["followUps"][number]>(
    db,
    `SELECT
      tasks.id,
      tasks.title,
      tasks.due_date AS dueDate,
      tasks.priority,
      COALESCE(companies.name, contacts.name, applications.role_title, 'PostGradOS') AS linkedEntity
    FROM tasks
    LEFT JOIN companies ON companies.id = tasks.linked_company_id
    LEFT JOIN contacts ON contacts.id = tasks.linked_contact_id
    LEFT JOIN applications ON applications.id = tasks.linked_application_id
    WHERE tasks.status = 'Open'
      AND tasks.due_date IS NOT NULL
    ORDER BY tasks.due_date ASC
    LIMIT 8`
  );

  const warmRelationships = selectRows<DashboardSummary["warmRelationships"][number]>(
    db,
    `SELECT
      contacts.id,
      contacts.name,
      COALESCE(companies.name, 'Unassigned') AS company,
      COALESCE(contacts.title, '') AS title,
      contacts.warmth_score AS warmthScore,
      contacts.next_touch_date AS nextTouchDate
    FROM contacts
    LEFT JOIN companies ON companies.id = contacts.company_id
    WHERE contacts.warmth_score >= 3
    ORDER BY contacts.warmth_score DESC, contacts.next_touch_date ASC
    LIMIT 6`
  );

  const companyGaps = selectRows<DashboardSummary["companyGaps"][number]>(
    db,
    `SELECT
      companies.id,
      companies.name,
      companies.priority,
      companies.fit_score AS fitScore,
      CASE
        WHEN (SELECT COUNT(*) FROM contacts WHERE contacts.company_id = companies.id) = 0 THEN 'No relationship path logged'
        WHEN (SELECT COUNT(*) FROM applications WHERE applications.company_id = companies.id) = 0 THEN 'No application tracked'
        ELSE 'Needs next action'
      END AS gap
    FROM companies
    WHERE companies.priority IN ('A', 'B')
      AND (
        (SELECT COUNT(*) FROM contacts WHERE contacts.company_id = companies.id) = 0
        OR (SELECT COUNT(*) FROM applications WHERE applications.company_id = companies.id) = 0
        OR COALESCE(companies.next_action, '') = ''
      )
    ORDER BY
      CASE companies.priority WHEN 'A' THEN 0 ELSE 1 END,
      companies.fit_score DESC
    LIMIT 6`
  );

  return {
    generatedAt: nowIso(),
    databasePath: getDbPath(),
    stats: {
      activeApplications: selectValue(
        db,
        `SELECT COUNT(*) AS count FROM applications WHERE status IN (${activeStatusPlaceholders})`,
        activeStatuses
      ),
      followUpsDue: selectValue(
        db,
        "SELECT COUNT(*) AS count FROM tasks WHERE status = 'Open' AND due_date <= ?",
        [today]
      ),
      overdueFollowUps: selectValue(
        db,
        "SELECT COUNT(*) AS count FROM tasks WHERE status = 'Open' AND due_date < ?",
        [today]
      ),
      warmContacts: selectValue(db, "SELECT COUNT(*) AS count FROM contacts WHERE warmth_score >= 3"),
      aTierTargets: selectValue(db, "SELECT COUNT(*) AS count FROM companies WHERE priority = 'A'"),
      interviews: selectValue(
        db,
        "SELECT COUNT(*) AS count FROM applications WHERE status IN ('Phone Screen', 'First Round', 'Second Round', 'Final Round')"
      ),
      companiesWithoutContacts: selectValue(
        db,
        "SELECT COUNT(*) AS count FROM companies WHERE (SELECT COUNT(*) FROM contacts WHERE contacts.company_id = companies.id) = 0"
      ),
      staleContacts: selectValue(
        db,
        "SELECT COUNT(*) AS count FROM contacts WHERE next_touch_date IS NOT NULL AND next_touch_date < ?",
        [today]
      )
    },
    careerMoves,
    pipeline,
    followUps,
    warmRelationships,
    companyGaps
  };
}

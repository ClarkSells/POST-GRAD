import type {
  AppDataSnapshot,
  Application,
  Company,
  Contact,
  DashboardSummary,
  EntityPayload,
  HealthCheck,
  Interaction,
  RoleTarget,
  SettingsSnapshot,
  Task
} from "./types";

type PostgradApi = NonNullable<Window["postgrad"]>;

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function nowIso() {
  return new Date().toISOString();
}

function idFor(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

const previewCompanies: Company[] = [
  {
    id: "preview_cbre",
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
    next_action: "Research Dallas industrial teams and add contacts only after real outreach.",
    notes: "High-priority platform with broad Dallas CRE exposure.",
    source_group: "Big National CRE Brokerages / Investment Sales",
    source_note: "Browser preview seed from canvas-derived target universe.",
    contactsCount: 0,
    applicationsCount: 0,
    openTasksCount: 0,
    interactionsCount: 0
  },
  {
    id: "preview_jll",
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
    notes: "Strong fit for finance-heavy CRE analyst roles.",
    source_group: "Big National CRE Brokerages / Investment Sales",
    source_note: "Browser preview seed from canvas-derived target universe.",
    contactsCount: 0,
    applicationsCount: 0,
    openTasksCount: 0,
    interactionsCount: 0
  },
  {
    id: "preview_hillwood",
    name: "Hillwood",
    category: "Development",
    priority: "A",
    city_focus: "DFW",
    role_lanes: "Development; Industrial; Land",
    website: "https://www.hillwood.com",
    careers_url: "",
    linkedin_url: "",
    status: "Target",
    fit_score: 89,
    next_action: "Research AllianceTexas and open development analyst lanes.",
    notes: "DFW development target with strong industrial story value.",
    source_group: "Development Companies; Industrial Owners / REITs / Operators",
    source_note: "Browser preview seed from canvas-derived target universe.",
    contactsCount: 0,
    applicationsCount: 0,
    openTasksCount: 0,
    interactionsCount: 0
  }
];

const previewContacts: Contact[] = [];

const previewApplications: Application[] = [];

const previewTasks: Task[] = [];

const previewInteractions: Interaction[] = [];

const previewRoleTargets: RoleTarget[] = [
  {
    id: "preview_role_industrial",
    title: "Industrial Investment Sales",
    lane: "Big National CRE Brokerages / Investment Sales",
    priority: "A",
    status: "Target",
    target_company_id: "preview_cbre",
    targetCompanyName: "CBRE",
    notes: "Primary brokerage lane for analyst and junior broker paths.",
    source_group: "Best Fit Role Targets Inside Firms",
    source_note: "Browser preview seed from canvas-derived target universe.",
    created_at: nowIso(),
    updated_at: nowIso()
  },
  {
    id: "preview_role_capital_markets",
    title: "Capital Markets Analyst",
    lane: "Capital Markets / Debt / Mortgage Banking",
    priority: "A",
    status: "Target",
    target_company_id: "preview_jll",
    targetCompanyName: "JLL",
    notes: "Finance-heavy lane for debt, equity, and investment sales platforms.",
    source_group: "Best Fit Role Targets Inside Firms",
    source_note: "Browser preview seed from canvas-derived target universe.",
    created_at: nowIso(),
    updated_at: nowIso()
  },
  {
    id: "preview_role_research",
    title: "Research Analyst",
    lane: "CRE Tech / Data / Research / Analytics",
    priority: "A",
    status: "Researching",
    target_company_id: null,
    targetCompanyName: "",
    notes: "MIS plus CRE research path for data and analytics employers.",
    source_group: "Best Fit Role Targets Inside Firms",
    source_note: "Browser preview seed from canvas-derived target universe.",
    created_at: nowIso(),
    updated_at: nowIso()
  }
];

const previewSettings: SettingsSnapshot = {
  databasePath: "browser-preview://postgrados.sqlite",
  obsidianVaultPath: "",
  backupFolder: "",
  defaultCityFocus: "DFW",
  defaultRoleLane: "Industrial Investment Sales"
};

function buildPreviewSummary(): DashboardSummary {
  return {
    generatedAt: nowIso(),
    databasePath: previewSettings.databasePath,
    stats: {
      activeApplications: previewApplications.filter((app) => !["Offer", "Rejected", "Paused"].includes(app.status)).length,
      followUpsDue: previewTasks.filter((task) => task.status === "Open" && task.due_date && task.due_date <= dateOffset(0)).length,
      overdueFollowUps: previewTasks.filter((task) => task.status === "Open" && task.due_date && task.due_date < dateOffset(0)).length,
      warmContacts: previewContacts.filter((contact) => contact.warmth_score >= 3).length,
      aTierTargets: previewCompanies.filter((company) => company.priority === "A").length,
      interviews: previewApplications.filter((app) => ["Phone Screen", "First Round", "Second Round", "Final Round"].includes(app.status)).length,
      companiesWithoutContacts: previewCompanies.filter((company) => company.contactsCount === 0).length,
      staleContacts: previewContacts.filter((contact) => contact.next_touch_date && contact.next_touch_date < dateOffset(0)).length
    },
    careerMoves: previewTasks.map((task) => ({
      id: task.id,
      title: task.title,
      priority: task.priority,
      dueDate: task.due_date,
      linkedEntity: task.linkedCompanyName || task.linkedContactName || "PostGradOS",
      kind: task.task_type
    })),
    pipeline: Array.from(new Set(previewApplications.map((app) => app.status))).map((status) => ({
      status,
      count: previewApplications.filter((app) => app.status === status).length
    })),
    followUps: previewTasks.map((task) => ({
      id: task.id,
      title: task.title,
      dueDate: task.due_date,
      priority: task.priority,
      linkedEntity: task.linkedCompanyName || task.linkedContactName || "PostGradOS"
    })),
    warmRelationships: previewContacts
      .filter((contact) => contact.warmth_score >= 3)
      .map((contact) => ({
        id: contact.id,
        name: contact.name,
        company: contact.companyName,
        title: contact.title,
        warmthScore: contact.warmth_score,
        nextTouchDate: contact.next_touch_date
      })),
    companyGaps: previewCompanies
      .filter((company) => company.contactsCount === 0 || company.applicationsCount === 0)
      .map((company) => ({
        id: company.id,
        name: company.name,
        priority: company.priority,
        fitScore: company.fit_score,
        gap: company.contactsCount === 0 ? "No relationship path logged" : "No active application"
      }))
  };
}

function previewSnapshot(): AppDataSnapshot {
  return {
    companies: previewCompanies,
    roleTargets: previewRoleTargets,
    contacts: previewContacts,
    applications: previewApplications,
    tasks: previewTasks,
    interactions: previewInteractions,
    resumeVersions: [],
    interviewStories: [],
    weeklyPlan: {
      week_start_date: dateOffset(-3),
      week_end_date: dateOffset(3),
      notes: "Preview weekly execution plan.",
      goals: [
        { label: "New contacts", goal: 5, actual: 0, tone: "blue" },
        { label: "Follow-ups", goal: 5, actual: 0, tone: "green" },
        { label: "Applications", goal: 3, actual: 0, tone: "gold" }
      ]
    },
    settings: previewSettings
  };
}

function upsert<T extends { id: string }>(rows: T[], id: string, payload: EntityPayload): T {
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) {
    throw new Error("Preview record was not found.");
  }
  rows[index] = { ...rows[index], ...payload } as T;
  return rows[index];
}

function clearPreviewActivity(): HealthCheck {
  previewContacts.length = 0;
  previewApplications.length = 0;
  previewTasks.length = 0;
  previewInteractions.length = 0;
  for (const company of previewCompanies) {
    company.contactsCount = 0;
    company.applicationsCount = 0;
    company.openTasksCount = 0;
    company.interactionsCount = 0;
  }
  return {
    ok: true,
    databasePath: previewSettings.databasePath,
    companyCount: previewCompanies.length,
    contactCount: 0,
    applicationCount: 0,
    taskCount: 0,
    roleTargetCount: previewRoleTargets.length
  };
}

const browserPreviewApi: PostgradApi = {
  health: {
    async check(): Promise<HealthCheck> {
      return {
        ok: true,
        databasePath: previewSettings.databasePath,
        companyCount: previewCompanies.length,
        contactCount: previewContacts.length,
        applicationCount: previewApplications.length,
        taskCount: previewTasks.length,
        roleTargetCount: previewRoleTargets.length
      };
    }
  },
  dashboard: {
    async getSummary(): Promise<DashboardSummary> {
      return buildPreviewSummary();
    }
  },
  data: {
    async getSnapshot(): Promise<AppDataSnapshot> {
      return previewSnapshot();
    }
  },
  companies: {
    async list() {
      return previewCompanies;
    },
    async create(payload) {
      const company = {
        id: idFor("company"),
        contactsCount: 0,
        applicationsCount: 0,
        openTasksCount: 0,
        interactionsCount: 0,
        ...payload
      } as Company;
      previewCompanies.push(company);
      return company;
    },
    async update(id, payload) {
      return upsert(previewCompanies, id, payload);
    },
    async delete(id) {
      previewCompanies.splice(previewCompanies.findIndex((company) => company.id === id), 1);
      return { ok: true };
    }
  },
  roleTargets: {
    async list() {
      return previewRoleTargets;
    },
    async create(payload) {
      const company = previewCompanies.find((item) => item.id === payload.target_company_id);
      const roleTarget = {
        id: idFor("role"),
        title: "",
        lane: "",
        priority: "B",
        status: "Target",
        target_company_id: null,
        targetCompanyName: company?.name ?? "",
        notes: "",
        source_group: "",
        source_note: "",
        created_at: nowIso(),
        updated_at: nowIso(),
        ...payload
      } as RoleTarget;
      previewRoleTargets.push(roleTarget);
      return roleTarget;
    },
    async update(id, payload) {
      const company = previewCompanies.find((item) => item.id === payload.target_company_id);
      return upsert(previewRoleTargets, id, { ...payload, targetCompanyName: company?.name ?? "" });
    },
    async delete(id) {
      previewRoleTargets.splice(previewRoleTargets.findIndex((roleTarget) => roleTarget.id === id), 1);
      return { ok: true };
    }
  },
  contacts: {
    async list() {
      return previewContacts;
    },
    async create(payload) {
      const contact = { id: idFor("contact"), openTasksCount: 0, interactionsCount: 0, ...payload } as Contact;
      previewContacts.push(contact);
      return contact;
    },
    async update(id, payload) {
      return upsert(previewContacts, id, payload);
    },
    async delete(id) {
      previewContacts.splice(previewContacts.findIndex((contact) => contact.id === id), 1);
      return { ok: true };
    }
  },
  applications: {
    async list() {
      return previewApplications;
    },
    async create(payload) {
      const application = { id: idFor("application"), openTasksCount: 0, interactionsCount: 0, ...payload } as Application;
      previewApplications.push(application);
      return application;
    },
    async update(id, payload) {
      return upsert(previewApplications, id, payload);
    },
    async delete(id) {
      previewApplications.splice(previewApplications.findIndex((application) => application.id === id), 1);
      return { ok: true };
    }
  },
  tasks: {
    async list() {
      return previewTasks;
    },
    async create(payload) {
      const task = { id: idFor("task"), source: "preview", completed_at: null, ...payload } as Task;
      previewTasks.push(task);
      return task;
    },
    async update(id, payload) {
      return upsert(previewTasks, id, payload);
    },
    async delete(id) {
      previewTasks.splice(previewTasks.findIndex((task) => task.id === id), 1);
      return { ok: true };
    }
  },
  interactions: {
    async list() {
      return previewInteractions;
    },
    async create(payload) {
      const interaction = { id: idFor("interaction"), created_at: nowIso(), ...payload } as Interaction;
      previewInteractions.push(interaction);
      return interaction;
    },
    async update(id, payload) {
      return upsert(previewInteractions, id, payload);
    },
    async delete(id) {
      previewInteractions.splice(previewInteractions.findIndex((interaction) => interaction.id === id), 1);
      return { ok: true };
    }
  },
  settings: {
    async update(payload) {
      Object.assign(previewSettings, payload);
      return previewSettings;
    },
    async clearUserActivity() {
      return clearPreviewActivity();
    },
    async resetFreshStart() {
      return clearPreviewActivity();
    }
  }
};

export function getPostgradApi(): PostgradApi {
  if (window.postgrad) {
    return window.postgrad;
  }

  if (import.meta.env.DEV) {
    return browserPreviewApi;
  }

  throw new Error("PostGradOS preload API is unavailable.");
}

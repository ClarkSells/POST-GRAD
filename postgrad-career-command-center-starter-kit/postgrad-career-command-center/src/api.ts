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
    next_action: "Add two Dallas industrial contacts.",
    notes: "High-priority platform with broad Dallas CRE exposure.",
    source_group: "Big National CRE Brokerages / Investment Sales",
    source_note: "Browser preview seed from canvas-derived target universe.",
    contactsCount: 1,
    applicationsCount: 1,
    openTasksCount: 1,
    interactionsCount: 1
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
    status: "Applied",
    fit_score: 91,
    next_action: "Follow up on capital markets analyst process.",
    notes: "Strong fit for finance-heavy CRE analyst roles.",
    source_group: "Big National CRE Brokerages / Investment Sales",
    source_note: "Browser preview seed from canvas-derived target universe.",
    contactsCount: 1,
    applicationsCount: 1,
    openTasksCount: 1,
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
    status: "Interviewing",
    fit_score: 89,
    next_action: "Prep AllianceTexas phone screen talking points.",
    notes: "DFW development target with strong industrial story value.",
    source_group: "Development Companies; Industrial Owners / REITs / Operators",
    source_note: "Browser preview seed from canvas-derived target universe.",
    contactsCount: 0,
    applicationsCount: 1,
    openTasksCount: 1,
    interactionsCount: 1
  }
];

const previewContacts: Contact[] = [
  {
    id: "preview_contact_ou",
    company_id: "preview_cbre",
    companyName: "CBRE",
    name: "OU Alumni Contact",
    title: "CRE Professional",
    email: "",
    phone: "",
    linkedin_url: "",
    relationship_type: "OU Alumni",
    warmth_score: 3,
    referral_potential: 4,
    last_touch_date: dateOffset(-35),
    next_touch_date: dateOffset(-1),
    notes: "Preview relationship path into CBRE.",
    openTasksCount: 1,
    interactionsCount: 1
  },
  {
    id: "preview_contact_jll",
    company_id: "preview_jll",
    companyName: "JLL",
    name: "DFW Industrial Broker",
    title: "Industrial Broker",
    email: "",
    phone: "",
    linkedin_url: "",
    relationship_type: "Cold Outreach",
    warmth_score: 2,
    referral_potential: 3,
    last_touch_date: dateOffset(-10),
    next_touch_date: dateOffset(2),
    notes: "Preview target contact.",
    openTasksCount: 1,
    interactionsCount: 0
  }
];

const previewApplications: Application[] = [
  {
    id: "preview_app_jll",
    company_id: "preview_jll",
    companyName: "JLL",
    role_title: "Capital Markets Analyst",
    location: "Dallas, TX",
    role_lane: "Capital Markets",
    application_url: "",
    status: "Applied",
    date_applied: dateOffset(-6),
    next_follow_up_date: dateOffset(0),
    referral_contact_id: "preview_contact_jll",
    referralContactName: "DFW Industrial Broker",
    probability_score: 58,
    notes: "Preview application process.",
    openTasksCount: 1,
    interactionsCount: 0
  },
  {
    id: "preview_app_cbre",
    company_id: "preview_cbre",
    companyName: "CBRE",
    role_title: "Industrial Investment Sales Analyst",
    location: "Dallas, TX",
    role_lane: "Industrial Investment Sales",
    application_url: "",
    status: "Need Referral",
    date_applied: null,
    next_follow_up_date: null,
    referral_contact_id: "preview_contact_ou",
    referralContactName: "OU Alumni Contact",
    probability_score: 52,
    notes: "Needs referral before applying.",
    openTasksCount: 1,
    interactionsCount: 1
  },
  {
    id: "preview_app_hillwood",
    company_id: "preview_hillwood",
    companyName: "Hillwood",
    role_title: "Development Analyst",
    location: "Fort Worth, TX",
    role_lane: "Development / Industrial",
    application_url: "",
    status: "Phone Screen",
    date_applied: dateOffset(-4),
    next_follow_up_date: dateOffset(0),
    referral_contact_id: null,
    referralContactName: "",
    probability_score: 64,
    notes: "Preview process that gives Mission Control interview-stage pressure.",
    openTasksCount: 1,
    interactionsCount: 1
  }
];

const previewTasks: Task[] = [
  {
    id: "preview_task_cbre",
    title: "Ask OU alumni contact for CBRE referral guidance",
    task_type: "Referral Ask",
    due_date: dateOffset(-1),
    priority: "Critical",
    status: "Open",
    linked_company_id: "preview_cbre",
    linked_contact_id: "preview_contact_ou",
    linked_application_id: "preview_app_cbre",
    linkedCompanyName: "CBRE",
    linkedContactName: "OU Alumni Contact",
    linkedApplicationTitle: "Industrial Investment Sales Analyst",
    completed_at: null,
    source: "preview",
    notes: "Need referral before moving application forward."
  },
  {
    id: "preview_task_jll",
    title: "Follow up on JLL capital markets analyst process",
    task_type: "Application Follow-Up",
    due_date: dateOffset(0),
    priority: "High",
    status: "Open",
    linked_company_id: "preview_jll",
    linked_contact_id: "preview_contact_jll",
    linked_application_id: "preview_app_jll",
    linkedCompanyName: "JLL",
    linkedContactName: "DFW Industrial Broker",
    linkedApplicationTitle: "Capital Markets Analyst",
    completed_at: null,
    source: "preview",
    notes: "Keep the process warm."
  },
  {
    id: "preview_task_hillwood",
    title: "Prep Hillwood phone screen talking points",
    task_type: "Interview Prep",
    due_date: dateOffset(0),
    priority: "Critical",
    status: "Open",
    linked_company_id: "preview_hillwood",
    linked_contact_id: null,
    linked_application_id: "preview_app_hillwood",
    linkedCompanyName: "Hillwood",
    linkedContactName: "",
    linkedApplicationTitle: "Development Analyst",
    completed_at: null,
    source: "preview",
    notes: "Use AllianceTexas and industrial development thesis as the anchor."
  }
];

const previewInteractions: Interaction[] = [
  {
    id: "preview_interaction_ou",
    contact_id: "preview_contact_ou",
    company_id: "preview_cbre",
    application_id: "preview_app_cbre",
    contactName: "OU Alumni Contact",
    companyName: "CBRE",
    applicationTitle: "Industrial Investment Sales Analyst",
    interaction_type: "LinkedIn",
    date: dateOffset(-35),
    summary: "Initial alumni response. Needs a better follow-up ask.",
    next_step: "Ask for referral guidance.",
    follow_up_date: dateOffset(-1),
    created_at: nowIso()
  },
  {
    id: "preview_interaction_hillwood",
    contact_id: null,
    company_id: "preview_hillwood",
    application_id: "preview_app_hillwood",
    contactName: "",
    companyName: "Hillwood",
    applicationTitle: "Development Analyst",
    interaction_type: "Call",
    date: dateOffset(-1),
    summary: "Recruiting screen scheduled around DFW industrial development interest.",
    next_step: "Prepare three concise market talking points.",
    follow_up_date: dateOffset(0),
    created_at: nowIso()
  }
];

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
    resumeVersions: [
      {
        id: "preview_resume_industrial",
        name: "Industrial Investment Sales Resume",
        target_lane: "Industrial Investment Sales",
        file_path: "",
        notes: "Draft resume target for brokerage analyst roles."
      },
      {
        id: "preview_resume_capital_markets",
        name: "Capital Markets Analyst Resume",
        target_lane: "Capital Markets / Debt",
        file_path: "",
        notes: "Preview variant for capital markets interviews."
      }
    ],
    interviewStories: [
      {
        id: "preview_story_strive",
        title: "STRIVE research packet built under deadline",
        skill_shown: "CRE research and execution",
        situation: "Broker needed clean market context before outreach.",
        task: "Create a useful analyst-ready research packet.",
        action: "Structured company, property, and owner notes into a decision-ready summary.",
        result: "Built a reusable proof point for brokerage interviews.",
        best_used_for: "Why CRE / analyst execution / ownership research"
      },
      {
        id: "preview_story_system",
        title: "Built a local CRE recruiting command center",
        skill_shown: "Systems thinking and execution",
        situation: "The job search needed more discipline than spreadsheets could provide.",
        task: "Connect firms, people, applications, and follow-ups.",
        action: "Designed a local SQLite-backed command center.",
        result: "Turned scattered activity into a repeatable operating system.",
        best_used_for: "Systems builder / CRE tech / analyst discipline"
      }
    ],
    weeklyPlan: {
      week_start_date: dateOffset(-3),
      week_end_date: dateOffset(3),
      notes: "Preview weekly execution plan.",
      goals: [
        { label: "New contacts", goal: 5, actual: previewContacts.length, tone: "blue" },
        { label: "Follow-ups", goal: 5, actual: previewTasks.filter((task) => task.status === "Done").length, tone: "green" },
        { label: "Applications", goal: 3, actual: previewApplications.filter((app) => app.date_applied).length, tone: "gold" }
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

export type PageKey =
  | "mission"
  | "companies"
  | "roleTargets"
  | "applications"
  | "contacts"
  | "followups"
  | "resume"
  | "weekly"
  | "exports"
  | "settings";

export type EntityKind = "company" | "roleTarget" | "contact" | "application" | "task" | "interaction";

export type Company = {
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

export type RoleTarget = {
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

export type Contact = {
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

export type Application = {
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

export type Task = {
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

export type Interaction = {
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

export type ResumeVersion = {
  id: string;
  name: string;
  target_lane: string;
  file_path: string;
  notes: string;
};

export type InterviewStory = {
  id: string;
  title: string;
  skill_shown: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  best_used_for: string;
};

export type WeeklyPlan = {
  week_start_date: string;
  week_end_date: string;
  goals: Array<{ label: string; goal: number; actual: number; tone: string }>;
  notes: string;
};

export type SettingsSnapshot = {
  databasePath: string;
  obsidianVaultPath: string;
  backupFolder: string;
  defaultCityFocus: string;
  defaultRoleLane: string;
};

export type EntityPayload = Record<string, unknown>;

export type DashboardSummary = {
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

export type AppDataSnapshot = {
  companies: Company[];
  roleTargets: RoleTarget[];
  contacts: Contact[];
  applications: Application[];
  tasks: Task[];
  interactions: Interaction[];
  resumeVersions: ResumeVersion[];
  interviewStories: InterviewStory[];
  weeklyPlan: WeeklyPlan;
  settings: SettingsSnapshot;
};

export type HealthCheck = {
  ok: boolean;
  databasePath: string;
  companyCount: number;
  contactCount: number;
  applicationCount: number;
  taskCount: number;
  roleTargetCount: number;
};

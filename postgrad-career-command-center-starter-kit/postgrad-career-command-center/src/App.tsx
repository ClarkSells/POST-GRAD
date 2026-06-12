import { type FormEvent, useEffect, useMemo, useState } from "react";
import { getPostgradApi } from "./api";
import { compareCommandItems, getDueTone, isDueOnOrBefore, isOpenPipelineStatus } from "./lib/dashboardRules";
import type {
  AppDataSnapshot,
  Application,
  Company,
  Contact,
  DashboardSummary,
  EntityKind,
  EntityPayload,
  HealthCheck,
  Interaction,
  PageKey,
  RoleTarget,
  SettingsSnapshot,
  Task
} from "./types";

const navigation: Array<{ key: PageKey; label: string; eyebrow: string }> = [
  { key: "mission", label: "Mission Control", eyebrow: "Daily moves" },
  { key: "companies", label: "Company Bank", eyebrow: "Target bank" },
  { key: "roleTargets", label: "Role Targets", eyebrow: "Target lanes" },
  { key: "applications", label: "Application Pipeline", eyebrow: "Pipeline" },
  { key: "contacts", label: "Networking CRM", eyebrow: "Network" },
  { key: "followups", label: "Follow-Up Command", eyebrow: "Due queue" },
  { key: "resume", label: "Resume & Interview", eyebrow: "Proof" },
  { key: "weekly", label: "Weekly Game Plan", eyebrow: "Execution" },
  { key: "exports", label: "Obsidian Export", eyebrow: "Markdown" },
  { key: "settings", label: "Settings", eyebrow: "Local paths" }
];

const companyPriorities = ["A", "B", "C", "Watchlist"];
const companyStatuses = ["Not Researched", "Researching", "Target", "Networked", "Applied", "Interviewing", "Rejected", "Paused", "Future Watchlist"];
const roleTargetStatuses = ["Target", "Researching", "Networking", "Applied", "Interviewing", "Paused", "Archived"];
const applicationStatuses = ["Saved", "Need Referral", "Applied", "Follow-Up Needed", "Phone Screen", "First Round", "Second Round", "Final Round", "Offer", "Rejected", "Paused"];
const taskPriorities = ["Critical", "High", "Medium", "Low"];
const taskStatuses = ["Open", "Done", "Snoozed", "Canceled"];
const relationshipTypes = ["STRIVE", "OU Alumni", "Delt", "Family Friend", "Cold Outreach", "Alumni", "Broker", "Recruiter", "Developer", "Investor", "Classmate", "Professor"];
const interactionTypes = ["Email", "Call", "LinkedIn", "Coffee Chat", "Meeting", "Thank-You Note", "Referral Ask", "Interview"];

type ModalState =
  | { kind: "company"; mode: "create" | "edit"; record?: Company }
  | { kind: "roleTarget"; mode: "create" | "edit"; record?: RoleTarget }
  | { kind: "contact"; mode: "create" | "edit"; record?: Contact }
  | { kind: "application"; mode: "create" | "edit"; record?: Application }
  | { kind: "task"; mode: "create" | "edit"; record?: Task }
  | { kind: "interaction"; mode: "create" | "edit"; record?: Interaction };

type SelectedState = { kind: EntityKind; id: string } | null;
type SearchSelection = NonNullable<SelectedState>;

const entityLabels: Record<NonNullable<ModalState>["kind"], string> = {
  company: "Company",
  roleTarget: "Role Target",
  contact: "Contact",
  application: "Application",
  task: "Task",
  interaction: "Interaction"
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDate(value: string | null) {
  if (!value) {
    return "Unscheduled";
  }
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric"
  }).format(new Date(`${value}T12:00:00`));
}

function classNames(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function textValue(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function includesQuery(values: unknown[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }
  return values.some((value) => textValue(value).toLowerCase().includes(normalized));
}

function companyById(data: AppDataSnapshot | null, id: string | null | undefined) {
  return data?.companies.find((company) => company.id === id) ?? null;
}

function contactById(data: AppDataSnapshot | null, id: string | null | undefined) {
  return data?.contacts.find((contact) => contact.id === id) ?? null;
}

function applicationById(data: AppDataSnapshot | null, id: string | null | undefined) {
  return data?.applications.find((application) => application.id === id) ?? null;
}

function roleTargetById(data: AppDataSnapshot | null, id: string | null | undefined) {
  return data?.roleTargets.find((roleTarget) => roleTarget.id === id) ?? null;
}

function requireRecord(modal: ModalState) {
  if (!modal.record) {
    throw new Error("Edit record is missing.");
  }
  return modal.record;
}

function Badge({ value, tone = "neutral" }: { value: string | number; tone?: string }) {
  return <span className={classNames("badge", `badge-${tone.toLowerCase().replace(/\s+/g, "-")}`)}>{value}</span>;
}

function IconButton({ label, onClick, tone = "ghost" }: { label: string; onClick: () => void; tone?: "ghost" | "danger" }) {
  return (
    <button className={classNames("icon-button", tone === "danger" && "danger")} aria-label={label} title={label} onClick={onClick}>
      {label.slice(0, 1)}
    </button>
  );
}

function EmptyState({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      <span>{detail}</span>
      {action}
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section className="panel error-state">
      <div>
        <span className="eyebrow">Runtime check</span>
        <h2>Local data did not load</h2>
        <p>{message}</p>
      </div>
      <button className="primary-button" onClick={onRetry}>
        Retry
      </button>
    </section>
  );
}

function LoadingPanel() {
  return (
    <section className="panel loading-panel">
      <div className="loading-line wide" />
      <div className="loading-line" />
      <div className="loading-grid">
        <div />
        <div />
        <div />
      </div>
    </section>
  );
}

function StatCard({ label, value, detail, tone }: { label: string; value: number; detail: string; tone: string }) {
  return (
    <article className={classNames("stat-card", `stat-${tone}`)}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function compactNumber(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value);
}

function percentOf(actual: number, goal: number) {
  if (goal <= 0) {
    return 100;
  }
  return Math.min(100, Math.max(0, Math.round((actual / goal) * 100)));
}

function daysFromToday(value: string | null) {
  if (!value) {
    return null;
  }
  const oneDayMs = 24 * 60 * 60 * 1000;
  const target = new Date(`${value}T12:00:00`).getTime();
  const today = new Date(`${todayIso()}T12:00:00`).getTime();
  return Math.round((target - today) / oneDayMs);
}

function duePhrase(value: string | null) {
  const delta = daysFromToday(value);
  if (delta === null) {
    return "No date";
  }
  if (delta < 0) {
    return `${Math.abs(delta)}d overdue`;
  }
  if (delta === 0) {
    return "Today";
  }
  if (delta === 1) {
    return "Tomorrow";
  }
  return `${delta}d out`;
}

function ProgressMeter({ value, tone = "green" }: { value: number; tone?: string }) {
  return (
    <div className={classNames("progress-track", `progress-${tone}`)}>
      <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

function MetricStrip({ items }: { items: Array<{ label: string; value: string | number; tone?: string }> }) {
  return (
    <div className="metric-strip">
      {items.map((item) => (
        <div className={classNames("metric-chip", item.tone && `metric-${item.tone}`)} key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  );
}

function InsightBoard({
  items
}: {
  items: Array<{
    eyebrow: string;
    title: string;
    detail: string;
    meta?: string;
    tone?: string;
  }>;
}) {
  return (
    <section className="insight-board">
      {items.map((item) => (
        <article className={classNames("insight-card", item.tone && `insight-${item.tone}`)} key={`${item.eyebrow}-${item.title}`}>
          <div>
            <span className="eyebrow">{item.eyebrow}</span>
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </div>
          {item.meta ? <span className="insight-meta">{item.meta}</span> : null}
        </article>
      ))}
    </section>
  );
}

function SignalCard({
  eyebrow,
  title,
  detail,
  tone = "neutral",
  children
}: {
  eyebrow: string;
  title: string;
  detail: string;
  tone?: string;
  children?: React.ReactNode;
}) {
  return (
    <article className={classNames("signal-card", `signal-${tone}`)}>
      <span className="eyebrow">{eyebrow}</span>
      <strong>{title}</strong>
      <p>{detail}</p>
      {children}
    </article>
  );
}

function PageHeader({
  eyebrow,
  title,
  detail,
  actions
}: {
  eyebrow: string;
  title: string;
  detail?: string;
  actions?: React.ReactNode;
}) {
  return (
    <section className="page-header">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {detail ? <p>{detail}</p> : null}
      </div>
      {actions ? <div className="header-actions">{actions}</div> : null}
    </section>
  );
}

function FilterBar({
  query,
  onQuery,
  children,
  placeholder = "Search records"
}: {
  query: string;
  onQuery: (value: string) => void;
  children?: React.ReactNode;
  placeholder?: string;
}) {
  return (
    <div className="filters">
      <input value={query} onChange={(event) => onQuery(event.target.value)} placeholder={placeholder} />
      {children}
    </div>
  );
}

function LinkedEntity({ task }: { task: Task }) {
  const text = task.linkedCompanyName || task.linkedContactName || task.linkedApplicationTitle || "PostGradOS";
  return <span>{text}</span>;
}

function relationshipTone(score: number) {
  if (score >= 5) {
    return "gold";
  }
  if (score >= 4) {
    return "green";
  }
  if (score >= 3) {
    return "blue";
  }
  return "neutral";
}

function priorityTone(priority: string) {
  if (priority === "Critical") {
    return "critical";
  }
  if (priority === "High") {
    return "high";
  }
  if (priority === "A") {
    return "gold";
  }
  if (priority === "B") {
    return "blue";
  }
  return "neutral";
}

function statusTone(status: string) {
  if (["Offer", "Final Round"].includes(status)) {
    return "gold";
  }
  if (["Interviewing", "Second Round", "First Round"].includes(status)) {
    return "green";
  }
  if (["Applied", "Phone Screen", "Target", "Networked"].includes(status)) {
    return "blue";
  }
  if (["Need Referral", "Follow-Up Needed"].includes(status)) {
    return "orange";
  }
  if (["Rejected", "Canceled"].includes(status)) {
    return "red";
  }
  return "neutral";
}

function MissionControl({
  summary,
  data,
  onEditTask,
  onCompleteTask,
  onCreateTask,
  onSelect
}: {
  summary: DashboardSummary;
  data: AppDataSnapshot;
  onEditTask: (task: Task) => void;
  onCompleteTask: (task: Task) => void;
  onCreateTask: () => void;
  onSelect: (selected: SelectedState) => void;
}) {
  const today = todayIso();
  const openTasks = data.tasks.filter((task) => task.status === "Open");
  const overdueTasks = openTasks.filter((task) => getDueTone(task.due_date, today) === "overdue");
  const todayTasks = openTasks.filter((task) => getDueTone(task.due_date, today) === "today");
  const weeklyProgress = data.weeklyPlan.goals.map((goal) => percentOf(goal.actual, goal.goal));
  const weeklyAverage = weeklyProgress.length > 0 ? Math.round(weeklyProgress.reduce((sum, value) => sum + value, 0) / weeklyProgress.length) : 0;
  const trackedRecords = data.companies.length + data.roleTargets.length + data.contacts.length + data.applications.length + data.tasks.length + data.interactions.length;
  const activePipelineCount = summary.pipeline.reduce((sum, item) => sum + item.count, 0);
  const urgentAction =
    overdueTasks[0]?.title ??
    todayTasks[0]?.title ??
    summary.companyGaps[0]?.gap ??
    "Keep the weekly execution rhythm moving.";
  const hotApplications = data.applications
    .filter((application) => isOpenPipelineStatus(application.status))
    .sort((a, b) => b.probability_score - a.probability_score)
    .slice(0, 4);
  const bestApplication = hotApplications[0];
  const priorityRoles = data.roleTargets
    .filter((roleTarget) => roleTarget.priority === "A" && roleTarget.status !== "Archived")
    .slice(0, 5);
  const bestRelationship = summary.warmRelationships[0];
  const topCoverageGap = summary.companyGaps[0];

  return (
    <div className="page-stack">
      <section className="hero-strip">
        <div>
          <span className="eyebrow">PostGradOS</span>
          <h1>Mission Control</h1>
          <p>Local CRE recruiting cockpit for deciding what matters today, who needs attention, and which process is moving.</p>
        </div>
        <div className="hero-meta">
          <span>Generated {new Date(summary.generatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
          <span>{summary.databasePath}</span>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard label="Active Apps" value={summary.stats.activeApplications} detail="Open recruiting processes" tone="blue" />
        <StatCard label="Due Now" value={summary.stats.followUpsDue} detail={`${summary.stats.overdueFollowUps} overdue`} tone="orange" />
        <StatCard label="Warm Contacts" value={summary.stats.warmContacts} detail="Warmth score 3+" tone="green" />
        <StatCard label="A-Tier Targets" value={summary.stats.aTierTargets} detail="Highest-priority firms" tone="gold" />
        <StatCard label="Role Targets" value={priorityRoles.length} detail="A-priority lanes" tone="blue" />
        <StatCard label="Gaps" value={summary.stats.companiesWithoutContacts} detail={`${summary.stats.staleContacts} stale contacts`} tone="purple" />
      </section>

      <section className="signal-grid">
        <SignalCard eyebrow="Next best action" title={urgentAction} detail="Ranked from overdue tasks, today's queue, and coverage gaps." tone={overdueTasks.length > 0 ? "red" : "green"}>
          <MetricStrip
            items={[
              { label: "Overdue", value: overdueTasks.length, tone: overdueTasks.length > 0 ? "red" : "green" },
              { label: "Today", value: todayTasks.length, tone: "blue" },
              { label: "Open", value: openTasks.length, tone: "gold" }
            ]}
          />
        </SignalCard>
        <SignalCard eyebrow="Weekly execution" title={`${weeklyAverage}% of target pace`} detail={data.weeklyPlan.notes || "Goals are calculated from the local database."} tone="gold">
          <ProgressMeter value={weeklyAverage} tone="gold" />
        </SignalCard>
        <SignalCard eyebrow="Local database" title={`${compactNumber(trackedRecords)} tracked records`} detail="SQLite is local-only through the Electron preload boundary." tone="blue">
          <MetricStrip
            items={[
              { label: "Companies", value: data.companies.length },
              { label: "Roles", value: data.roleTargets.length },
              { label: "Contacts", value: data.contacts.length },
              { label: "Apps", value: activePipelineCount }
            ]}
          />
        </SignalCard>
      </section>

      <InsightBoard
        items={[
          {
            eyebrow: "Priority readout",
            title: bestApplication ? `${bestApplication.companyName} / ${bestApplication.role_title}` : "No live application pressure",
            detail: bestApplication
              ? `${bestApplication.status} with ${bestApplication.probability_score}% probability and ${duePhrase(bestApplication.next_follow_up_date)} follow-up.`
              : "Add or advance an application to give Mission Control a live process to manage.",
            meta: bestApplication ? "Pipeline" : "Setup",
            tone: bestApplication ? "gold" : "blue"
          },
          {
            eyebrow: "Warmest relationship",
            title: bestRelationship ? bestRelationship.name : "No warm path logged",
            detail: bestRelationship
              ? `${bestRelationship.company} / W${bestRelationship.warmthScore} / next touch ${duePhrase(bestRelationship.nextTouchDate)}.`
              : "Score relationship warmth to surface referral paths and next touches.",
            meta: bestRelationship ? "Network" : "CRM",
            tone: bestRelationship ? "green" : "orange"
          },
          {
            eyebrow: "Coverage risk",
            title: topCoverageGap ? topCoverageGap.name : "Coverage clean",
            detail: topCoverageGap ? topCoverageGap.gap : "A/B targets have contacts, application context, and next actions.",
            meta: topCoverageGap ? `${topCoverageGap.fitScore} fit` : "Healthy",
            tone: topCoverageGap ? "orange" : "green"
          }
        ]}
      />

      <section className="dashboard-grid">
        <article className="panel panel-large">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Ranked queue</span>
              <h2>Today&apos;s Career Moves</h2>
            </div>
            <button className="secondary-button" onClick={onCreateTask}>
              Add Move
            </button>
          </div>
          <div className="move-list">
            {summary.careerMoves.length === 0 ? (
              <EmptyState title="No open moves" detail="Create a follow-up, application task, or proof-bank task." />
            ) : (
              summary.careerMoves.map((move, index) => {
                const dueTone = getDueTone(move.dueDate, today);
                const task = data.tasks.find((item) => item.id === move.id);
                return (
                  <div className={classNames("move-row", dueTone === "overdue" && "is-overdue")} key={move.id}>
                    <span className="rank">{index + 1}</span>
                    <button className="row-main" onClick={() => task && onEditTask(task)}>
                      <strong>{move.title}</strong>
                      <span>{move.linkedEntity}</span>
                    </button>
                    <div className="row-badges">
                      <Badge value={move.priority} tone={priorityTone(move.priority)} />
                      <Badge value={dueTone === "none" ? move.kind : formatDate(move.dueDate)} tone={dueTone} />
                      {task ? (
                        <button className="mini-button" onClick={() => onCompleteTask(task)}>
                          Done
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Target lanes</span>
              <h2>Priority Role Targets</h2>
            </div>
          </div>
          <div className="compact-list">
            {priorityRoles.map((roleTarget) => (
              <button className="compact-row as-button" key={roleTarget.id} onClick={() => onSelect({ kind: "roleTarget", id: roleTarget.id })}>
                <div>
                  <strong>{roleTarget.title}</strong>
                  <span>{roleTarget.targetCompanyName || roleTarget.lane}</span>
                </div>
                <Badge value={roleTarget.status} tone={statusTone(roleTarget.status)} />
              </button>
            ))}
            {priorityRoles.length === 0 ? <EmptyState title="No priority roles" detail="Add a role target to focus the company bank." /> : null}
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Applications</span>
              <h2>Pipeline Snapshot</h2>
            </div>
          </div>
          <div className="pipeline-list">
            {applicationStatuses.map((status) => {
              const item = summary.pipeline.find((entry) => entry.status === status);
              if (!item) {
                return null;
              }
              return (
                <div className="pipeline-row" key={status}>
                  <div>
                    <span>{status}</span>
                    <ProgressMeter value={activePipelineCount === 0 ? 0 : Math.round((item.count / activePipelineCount) * 100)} tone={statusTone(status)} />
                  </div>
                  <strong>{item.count}</strong>
                </div>
              );
            })}
            {summary.pipeline.length === 0 ? <EmptyState title="No applications tracked" detail="Add a saved role or active process to build pipeline health." /> : null}
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Deal heat</span>
              <h2>Hot Applications</h2>
            </div>
          </div>
          <div className="compact-list">
            {hotApplications.map((application) => (
              <button className="compact-row as-button" key={application.id} onClick={() => onSelect({ kind: "application", id: application.id })}>
                <div>
                  <strong>{application.role_title}</strong>
                  <span>{application.companyName} / {application.status}</span>
                  <ProgressMeter value={application.probability_score} tone={application.probability_score >= 60 ? "gold" : "blue"} />
                </div>
                <Badge value={`${application.probability_score}%`} tone={application.probability_score >= 60 ? "gold" : "blue"} />
              </button>
            ))}
            {hotApplications.length === 0 ? <EmptyState title="No active applications" detail="Save a role or start a process to track deal heat." /> : null}
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Relationship pressure</span>
              <h2>Warmest Contacts</h2>
            </div>
          </div>
          <div className="compact-list">
            {summary.warmRelationships.map((contact) => (
              <button className="compact-row as-button" key={contact.id} onClick={() => onSelect({ kind: "contact", id: contact.id })}>
                <div>
                  <strong>{contact.name}</strong>
                  <span>{contact.company} / {formatDate(contact.nextTouchDate)}</span>
                </div>
                <Badge value={`W${contact.warmthScore}`} tone={relationshipTone(contact.warmthScore)} />
              </button>
            ))}
            {summary.warmRelationships.length === 0 ? <EmptyState title="No warm relationships" detail="Add contacts and set warmth scores to identify referral paths." /> : null}
          </div>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Coverage gaps</span>
              <h2>Target Gaps</h2>
            </div>
          </div>
          <div className="compact-list">
            {summary.companyGaps.map((company) => (
              <button className="compact-row as-button" key={company.id} onClick={() => onSelect({ kind: "company", id: company.id })}>
                <div>
                  <strong>{company.name}</strong>
                  <span>{company.gap}</span>
                </div>
                <Badge value={company.priority} tone={priorityTone(company.priority)} />
              </button>
            ))}
            {summary.companyGaps.length === 0 ? <EmptyState title="Coverage is clean" detail="A/B targets have contacts, application context, and next actions." /> : null}
          </div>
        </article>
      </section>
    </div>
  );
}

function CompanyBank({
  companies,
  onCreate,
  onEdit,
  onSelect
}: {
  companies: Company[];
  onCreate: () => void;
  onEdit: (record: Company) => void;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("All");
  const [status, setStatus] = useState("All");
  const [relationshipFilter, setRelationshipFilter] = useState("All");
  const [fitFilter, setFitFilter] = useState("All");
  const categories = useMemo(() => ["All", ...Array.from(new Set(companies.map((company) => company.category))).sort()], [companies]);
  const [category, setCategory] = useState("All");
  const aTierCount = companies.filter((company) => company.priority === "A").length;
  const noContactCount = companies.filter((company) => company.contactsCount === 0).length;
  const noApplicationCount = companies.filter((company) => company.applicationsCount === 0).length;
  const averageFit = companies.length === 0 ? 0 : Math.round(companies.reduce((sum, company) => sum + company.fit_score, 0) / companies.length);

  const filteredCompanies = useMemo(
    () =>
      companies.filter((company) => {
        const matchesQuery = includesQuery([company.name, company.category, company.role_lanes, company.city_focus, company.status, company.notes], query);
        const matchesPriority = priority === "All" || company.priority === priority;
        const matchesStatus = status === "All" || company.status === status;
        const matchesCategory = category === "All" || company.category === category;
        const matchesFit = fitFilter === "All" || company.fit_score >= Number(fitFilter);
        const matchesRelationship =
          relationshipFilter === "All" ||
          (relationshipFilter === "Has contacts" && company.contactsCount > 0) ||
          (relationshipFilter === "No contacts" && company.contactsCount === 0) ||
          (relationshipFilter === "Has application" && company.applicationsCount > 0) ||
          (relationshipFilter === "No application" && company.applicationsCount === 0);
        return matchesQuery && matchesPriority && matchesStatus && matchesCategory && matchesFit && matchesRelationship;
      }),
    [category, companies, fitFilter, priority, query, relationshipFilter, status]
  );
  const topFitCompany = [...filteredCompanies].sort((left, right) => right.fit_score - left.fit_score)[0];
  const uncoveredCompany = filteredCompanies.find((company) => company.priority === "A" && company.contactsCount === 0);
  const readyCompany = filteredCompanies.find((company) => company.contactsCount > 0 && company.applicationsCount === 0 && company.priority !== "Watchlist");

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Target universe"
        title="Company Bank"
        detail="Prioritized firms, coverage gaps, next actions, and linked recruiting activity."
        actions={
          <>
            <Badge value={`${filteredCompanies.length} visible`} tone="blue" />
            <button className="primary-button" onClick={onCreate}>
              Add Company
            </button>
          </>
        }
      />
      <MetricStrip
        items={[
          { label: "A-tier", value: aTierCount, tone: "gold" },
          { label: "No contacts", value: noContactCount, tone: noContactCount > 0 ? "orange" : "green" },
          { label: "No application", value: noApplicationCount, tone: "blue" },
          { label: "Avg fit", value: `${averageFit}%`, tone: "green" }
        ]}
      />
      <InsightBoard
        items={[
          {
            eyebrow: "Best visible fit",
            title: topFitCompany?.name ?? "No company selected",
            detail: topFitCompany
              ? `${topFitCompany.category} / ${topFitCompany.city_focus} / next action: ${topFitCompany.next_action || "not logged"}.`
              : "Add target firms or clear filters to rebuild the company command list.",
            meta: topFitCompany ? `${topFitCompany.fit_score} fit` : "Empty",
            tone: topFitCompany ? "gold" : "blue"
          },
          {
            eyebrow: "Coverage gap",
            title: uncoveredCompany?.name ?? "No A-tier relationship gaps",
            detail: uncoveredCompany
              ? "A-priority target with no logged contact. Add a relationship before the target goes stale."
              : "Visible A-tier firms have at least one relationship path logged.",
            meta: uncoveredCompany ? "Needs contact" : "Covered",
            tone: uncoveredCompany ? "orange" : "green"
          },
          {
            eyebrow: "Application opportunity",
            title: readyCompany?.name ?? "No ready gap",
            detail: readyCompany
              ? "Relationship coverage exists but no application is tracked yet. Decide whether this should enter the pipeline."
              : "No obvious relationship-backed application gap in the current filter set.",
            meta: readyCompany ? `${readyCompany.contactsCount} contacts` : "Review",
            tone: readyCompany ? "blue" : "neutral"
          }
        ]}
      />
      <section className="panel">
        <FilterBar query={query} onQuery={setQuery} placeholder="Search companies, lanes, markets">
          <select value={priority} onChange={(event) => setPriority(event.target.value)}>
            {["All", ...companyPriorities].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {["All", ...companyStatuses].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select value={relationshipFilter} onChange={(event) => setRelationshipFilter(event.target.value)}>
            {["All", "Has contacts", "No contacts", "Has application", "No application"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select value={fitFilter} onChange={(event) => setFitFilter(event.target.value)}>
            {["All", "90", "80", "70"].map((option) => (
              <option key={option} value={option}>
                {option === "All" ? "All fit scores" : `${option}+ fit`}
              </option>
            ))}
          </select>
        </FilterBar>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Fit</th>
                <th>Coverage</th>
                <th>Market</th>
                <th>Next Action</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filteredCompanies.map((company) => (
                <tr key={company.id}>
                  <td>
                    <button className="table-link" onClick={() => onSelect(company.id)}>
                      <strong>{company.name}</strong>
                      <span>{company.category}</span>
                    </button>
                  </td>
                  <td>
                    <Badge value={company.priority} tone={priorityTone(company.priority)} />
                  </td>
                  <td>
                    <Badge value={company.status} tone={statusTone(company.status)} />
                  </td>
                  <td>
                    <strong>{company.fit_score}</strong>
                    <ProgressMeter value={company.fit_score} tone={company.fit_score >= 90 ? "gold" : "blue"} />
                  </td>
                  <td>
                    <span>{company.contactsCount} contacts</span>
                    <span>{company.applicationsCount} apps</span>
                    <span>{company.openTasksCount} open tasks</span>
                  </td>
                  <td>{company.city_focus}</td>
                  <td>{company.next_action || "No next action logged"}</td>
                  <td>
                    <button className="mini-button" onClick={() => onEdit(company)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredCompanies.length === 0 ? <EmptyState title="No matching companies" detail="Adjust filters or add a new target." /> : null}
        </div>
      </section>
    </div>
  );
}

function RoleTargetsPage({
  roleTargets,
  onCreate,
  onEdit,
  onSelect
}: {
  roleTargets: RoleTarget[];
  onCreate: () => void;
  onEdit: (record: RoleTarget) => void;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("All");
  const [status, setStatus] = useState("All");
  const lanes = useMemo(() => ["All", ...Array.from(new Set(roleTargets.map((roleTarget) => roleTarget.lane))).sort()], [roleTargets]);
  const [lane, setLane] = useState("All");
  const priorityCount = roleTargets.filter((roleTarget) => roleTarget.priority === "A").length;
  const linkedCompanyCount = roleTargets.filter((roleTarget) => roleTarget.target_company_id).length;
  const activeCount = roleTargets.filter((roleTarget) => !["Archived", "Paused"].includes(roleTarget.status)).length;

  const filtered = useMemo(
    () =>
      roleTargets.filter((roleTarget) => {
        const matchesQuery = includesQuery([roleTarget.title, roleTarget.lane, roleTarget.status, roleTarget.targetCompanyName, roleTarget.notes, roleTarget.source_group], query);
        const matchesPriority = priority === "All" || roleTarget.priority === priority;
        const matchesStatus = status === "All" || roleTarget.status === status;
        const matchesLane = lane === "All" || roleTarget.lane === lane;
        return matchesQuery && matchesPriority && matchesStatus && matchesLane;
      }),
    [lane, priority, query, roleTargets, status]
  );
  const topLane = filtered.find((roleTarget) => roleTarget.priority === "A") ?? filtered[0];
  const unassignedLane = filtered.find((roleTarget) => !roleTarget.target_company_id && roleTarget.priority === "A");
  const activeLane = filtered.find((roleTarget) => ["Networking", "Applied", "Interviewing"].includes(roleTarget.status));

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Target lanes"
        title="Role Targets"
        detail="Editable role lanes from the old company bank canvas, separated from actual applications."
        actions={
          <>
            <Badge value={`${filtered.length} visible`} tone="blue" />
            <button className="primary-button" onClick={onCreate}>
              Add Role Target
            </button>
          </>
        }
      />
      <MetricStrip
        items={[
          { label: "A-priority", value: priorityCount, tone: "gold" },
          { label: "Linked companies", value: linkedCompanyCount, tone: "blue" },
          { label: "Active lanes", value: activeCount, tone: "green" },
          { label: "Total roles", value: roleTargets.length, tone: "neutral" }
        ]}
      />
      <InsightBoard
        items={[
          {
            eyebrow: "Primary lane",
            title: topLane?.title ?? "No role target visible",
            detail: topLane ? `${topLane.lane} / ${topLane.status}. ${topLane.notes || "No notes logged."}` : "Add a role target to tie companies to an actual recruiting thesis.",
            meta: topLane ? topLane.priority : "Empty",
            tone: topLane?.priority === "A" ? "gold" : "blue"
          },
          {
            eyebrow: "Assignment gap",
            title: unassignedLane?.title ?? "A-lanes assigned or filtered",
            detail: unassignedLane ? "High-priority role lane has no target company attached yet." : "No visible A-priority lane is missing a company assignment.",
            meta: unassignedLane ? "Unassigned" : "Clean",
            tone: unassignedLane ? "orange" : "green"
          },
          {
            eyebrow: "Live motion",
            title: activeLane?.title ?? "No active lane motion",
            detail: activeLane ? `${activeLane.status} at ${activeLane.targetCompanyName || "unassigned company"}.` : "Move one target lane into networking or applied status for demo pressure.",
            meta: activeLane?.status ?? "Target",
            tone: activeLane ? "green" : "neutral"
          }
        ]}
      />
      <section className="panel">
        <FilterBar query={query} onQuery={setQuery} placeholder="Search role targets, lanes, companies">
          <select value={priority} onChange={(event) => setPriority(event.target.value)}>
            {["All", ...companyPriorities].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {["All", ...roleTargetStatuses].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select value={lane} onChange={(event) => setLane(event.target.value)}>
            {lanes.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </FilterBar>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Role Target</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Lane</th>
                <th>Linked Company</th>
                <th>Source</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((roleTarget) => (
                <tr key={roleTarget.id}>
                  <td>
                    <button className="table-link" onClick={() => onSelect(roleTarget.id)}>
                      <strong>{roleTarget.title}</strong>
                      <span>{roleTarget.notes || "No role notes logged"}</span>
                    </button>
                  </td>
                  <td>
                    <Badge value={roleTarget.priority} tone={priorityTone(roleTarget.priority)} />
                  </td>
                  <td>
                    <Badge value={roleTarget.status} tone={statusTone(roleTarget.status)} />
                  </td>
                  <td>{roleTarget.lane}</td>
                  <td>{roleTarget.targetCompanyName || "Unassigned"}</td>
                  <td>{roleTarget.source_group || "Manual"}</td>
                  <td>
                    <button className="mini-button" onClick={() => onEdit(roleTarget)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? <EmptyState title="No matching role targets" detail="Adjust filters or add a target lane." /> : null}
        </div>
      </section>
    </div>
  );
}

function ApplicationsPage({
  applications,
  onCreate,
  onEdit,
  onSelect
}: {
  applications: Application[];
  onCreate: () => void;
  onEdit: (record: Application) => void;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [lane, setLane] = useState("All");
  const lanes = useMemo(() => ["All", ...Array.from(new Set(applications.map((application) => application.role_lane))).sort()], [applications]);
  const activeApplications = applications.filter((application) => isOpenPipelineStatus(application.status));
  const needsReferral = applications.filter((application) => application.status === "Need Referral").length;
  const dueFollowUps = applications.filter((application) => isDueOnOrBefore(application.next_follow_up_date, todayIso())).length;
  const averageProbability = activeApplications.length === 0 ? 0 : Math.round(activeApplications.reduce((sum, application) => sum + application.probability_score, 0) / activeApplications.length);
  const filtered = applications.filter(
    (application) =>
      includesQuery([application.role_title, application.companyName, application.role_lane, application.location, application.notes], query) &&
      (status === "All" || application.status === status) &&
      (lane === "All" || application.role_lane === lane)
  );
  const strongestApplication = [...activeApplications].sort((left, right) => right.probability_score - left.probability_score)[0];
  const nextFollowUp = [...activeApplications]
    .filter((application) => application.next_follow_up_date)
    .sort((left, right) => String(left.next_follow_up_date).localeCompare(String(right.next_follow_up_date)))[0];
  const referralGap = activeApplications.find((application) => application.status === "Need Referral" || !application.referral_contact_id);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Pipeline"
        title="Applications"
        detail="Track every process from saved role through offer, with referral paths and next follow-up dates."
        actions={<button className="primary-button" onClick={onCreate}>Add Application</button>}
      />
      <MetricStrip
        items={[
          { label: "Active", value: activeApplications.length, tone: "blue" },
          { label: "Need referral", value: needsReferral, tone: needsReferral > 0 ? "orange" : "green" },
          { label: "Due follow-up", value: dueFollowUps, tone: dueFollowUps > 0 ? "red" : "green" },
          { label: "Avg probability", value: `${averageProbability}%`, tone: "gold" }
        ]}
      />
      <InsightBoard
        items={[
          {
            eyebrow: "Strongest process",
            title: strongestApplication ? `${strongestApplication.companyName} / ${strongestApplication.role_title}` : "No active process",
            detail: strongestApplication
              ? `${strongestApplication.status} / ${strongestApplication.probability_score}% probability / ${strongestApplication.role_lane}.`
              : "Start or save an application to make pipeline health meaningful.",
            meta: strongestApplication?.status ?? "Empty",
            tone: strongestApplication ? "gold" : "blue"
          },
          {
            eyebrow: "Next follow-up",
            title: nextFollowUp ? nextFollowUp.companyName : "No dated follow-up",
            detail: nextFollowUp ? `${nextFollowUp.role_title} is ${duePhrase(nextFollowUp.next_follow_up_date)}.` : "Add follow-up dates to keep application processes from drifting.",
            meta: nextFollowUp ? formatDate(nextFollowUp.next_follow_up_date) : "Schedule",
            tone: nextFollowUp ? getDueTone(nextFollowUp.next_follow_up_date, todayIso()) : "orange"
          },
          {
            eyebrow: "Referral gap",
            title: referralGap ? referralGap.companyName : "Referral coverage logged",
            detail: referralGap ? `${referralGap.role_title} needs a warm path or explicit no-referral decision.` : "Visible active applications have referral context.",
            meta: referralGap ? "Needs path" : "Covered",
            tone: referralGap ? "orange" : "green"
          }
        ]}
      />
      <section className="kanban-preview">
        {applicationStatuses.slice(0, 9).map((pipelineStatus) => {
          const stageApplications = applications.filter((application) => application.status === pipelineStatus);
          const count = stageApplications.length;
          return (
            <div className="kanban-column" key={pipelineStatus}>
              <div>
                <strong>{pipelineStatus}</strong>
                <Badge value={count} tone={count > 0 ? statusTone(pipelineStatus) : "neutral"} />
              </div>
              {stageApplications.slice(0, 2).map((application) => (
                <button className="kanban-card" key={application.id} onClick={() => onSelect(application.id)}>
                  <strong>{application.companyName}</strong>
                  <span>{application.role_title}</span>
                </button>
              ))}
            </div>
          );
        })}
      </section>
      <section className="panel">
        <FilterBar query={query} onQuery={setQuery} placeholder="Search roles, companies, lanes">
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {["All", ...applicationStatuses].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select value={lane} onChange={(event) => setLane(event.target.value)}>
            {lanes.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </FilterBar>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Role</th>
                <th>Company</th>
                <th>Status</th>
                <th>Lane</th>
                <th>Next Follow-Up</th>
                <th>Referral</th>
                <th>Probability</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((application) => (
                <tr key={application.id}>
                  <td>
                    <button className="table-link" onClick={() => onSelect(application.id)}>
                      <strong>{application.role_title}</strong>
                      <span>{application.location || "Location not set"}</span>
                    </button>
                  </td>
                  <td>{application.companyName}</td>
                  <td>
                    <Badge value={application.status} tone={statusTone(application.status)} />
                  </td>
                  <td>{application.role_lane}</td>
                  <td>
                    <Badge value={formatDate(application.next_follow_up_date)} tone={getDueTone(application.next_follow_up_date, todayIso())} />
                  </td>
                  <td>{application.referralContactName || "No referral"}</td>
                  <td>
                    <strong>{application.probability_score}%</strong>
                    <ProgressMeter value={application.probability_score} tone={application.probability_score >= 60 ? "gold" : "blue"} />
                  </td>
                  <td>
                    <button className="mini-button" onClick={() => onEdit(application)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? <EmptyState title="No matching applications" detail="Add a role or adjust filters." /> : null}
        </div>
      </section>
    </div>
  );
}

function ContactsPage({
  contacts,
  onCreate,
  onEdit,
  onSelect
}: {
  contacts: Contact[];
  onCreate: () => void;
  onEdit: (record: Contact) => void;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [warmth, setWarmth] = useState("All");
  const [relationship, setRelationship] = useState("All");
  const warmContacts = contacts.filter((contact) => contact.warmth_score >= 3).length;
  const champions = contacts.filter((contact) => contact.warmth_score >= 5 || contact.referral_potential >= 5).length;
  const staleContacts = contacts.filter((contact) => getDueTone(contact.next_touch_date, todayIso()) === "overdue").length;
  const unassignedContacts = contacts.filter((contact) => !contact.company_id).length;
  const filtered = contacts.filter(
    (contact) =>
      includesQuery([contact.name, contact.companyName, contact.title, contact.relationship_type, contact.notes], query) &&
      (warmth === "All" || contact.warmth_score >= Number(warmth)) &&
      (relationship === "All" || contact.relationship_type === relationship)
  );
  const warmestContact = [...filtered].sort((left, right) => right.warmth_score + right.referral_potential - (left.warmth_score + left.referral_potential))[0];
  const staleContact = filtered.find((contact) => getDueTone(contact.next_touch_date, todayIso()) === "overdue");
  const referralContact = filtered.find((contact) => contact.referral_potential >= 4 && contact.openTasksCount === 0);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Networking CRM"
        title="Contacts"
        detail="Relationship warmth, referral potential, next-touch discipline, and interaction history."
        actions={<button className="primary-button" onClick={onCreate}>Add Contact</button>}
      />
      <MetricStrip
        items={[
          { label: "Warm", value: warmContacts, tone: "green" },
          { label: "Champions", value: champions, tone: "gold" },
          { label: "Stale", value: staleContacts, tone: staleContacts > 0 ? "red" : "green" },
          { label: "Unassigned", value: unassignedContacts, tone: unassignedContacts > 0 ? "orange" : "blue" }
        ]}
      />
      <InsightBoard
        items={[
          {
            eyebrow: "Warmest path",
            title: warmestContact ? `${warmestContact.name} / ${warmestContact.companyName}` : "No relationship visible",
            detail: warmestContact ? `${warmestContact.title || "No title"} / ${warmestContact.relationship_type}.` : "Add contacts and warmth scores to surface referral paths.",
            meta: warmestContact ? `W${warmestContact.warmth_score} R${warmestContact.referral_potential}` : "Empty",
            tone: warmestContact ? "green" : "blue"
          },
          {
            eyebrow: "Stale touch",
            title: staleContact?.name ?? "No stale visible touches",
            detail: staleContact ? `${staleContact.companyName} was due ${duePhrase(staleContact.next_touch_date)}.` : "Current filters do not show an overdue relationship touch.",
            meta: staleContact ? formatDate(staleContact.next_touch_date) : "Clean",
            tone: staleContact ? "red" : "green"
          },
          {
            eyebrow: "Referral action",
            title: referralContact?.name ?? "No idle champion",
            detail: referralContact ? "High referral potential with no open task. Create a specific ask or touchpoint." : "No high-referral contact is sitting without open work.",
            meta: referralContact ? "Create ask" : "Covered",
            tone: referralContact ? "gold" : "neutral"
          }
        ]}
      />
      <section className="panel">
        <FilterBar query={query} onQuery={setQuery} placeholder="Search contacts, firms, titles">
          <select value={warmth} onChange={(event) => setWarmth(event.target.value)}>
            {["All", "3", "4", "5"].map((option) => (
              <option key={option}>{option === "All" ? "All warmth" : `Warmth ${option}+`}</option>
            ))}
          </select>
          <select value={relationship} onChange={(event) => setRelationship(event.target.value)}>
            {["All", ...relationshipTypes].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </FilterBar>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Company</th>
                <th>Relationship</th>
                <th>Warmth</th>
                <th>Referral</th>
                <th>Last Touch</th>
                <th>Next Touch</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((contact) => (
                <tr key={contact.id}>
                  <td>
                    <button className="table-link" onClick={() => onSelect(contact.id)}>
                      <strong>{contact.name}</strong>
                      <span>{contact.title || "Title not set"}</span>
                    </button>
                  </td>
                  <td>{contact.companyName}</td>
                  <td>{contact.relationship_type}</td>
                  <td>
                    <Badge value={`W${contact.warmth_score}`} tone={relationshipTone(contact.warmth_score)} />
                  </td>
                  <td>
                    <strong>{contact.referral_potential}/5</strong>
                    <ProgressMeter value={contact.referral_potential * 20} tone={relationshipTone(contact.referral_potential)} />
                  </td>
                  <td>{formatDate(contact.last_touch_date)}</td>
                  <td>
                    <Badge value={formatDate(contact.next_touch_date)} tone={getDueTone(contact.next_touch_date, todayIso())} />
                  </td>
                  <td>
                    <button className="mini-button" onClick={() => onEdit(contact)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? <EmptyState title="No matching contacts" detail="Add a relationship or loosen the filters." /> : null}
        </div>
      </section>
    </div>
  );
}

function FollowUpsPage({
  tasks,
  onCreate,
  onEdit,
  onComplete,
  onSnooze
}: {
  tasks: Task[];
  onCreate: () => void;
  onEdit: (record: Task) => void;
  onComplete: (record: Task) => void;
  onSnooze: (record: Task) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Open");
  const [due, setDue] = useState("All");
  const today = todayIso();
  const openTasks = tasks.filter((task) => task.status === "Open");
  const overdueCount = openTasks.filter((task) => getDueTone(task.due_date, today) === "overdue").length;
  const todayCount = openTasks.filter((task) => getDueTone(task.due_date, today) === "today").length;
  const upcomingCount = openTasks.filter((task) => getDueTone(task.due_date, today) === "upcoming").length;
  const filtered = tasks
    .filter((task) => {
      const dueTone = getDueTone(task.due_date, today);
      const matchesDue = due === "All" || dueTone === due.toLowerCase() || (due === "No date" && !task.due_date);
      return (
        includesQuery([task.title, task.task_type, task.linkedCompanyName, task.linkedContactName, task.linkedApplicationTitle, task.notes], query) &&
        (status === "All" || task.status === status) &&
        matchesDue
      );
    })
    .sort((a, b) => compareCommandItems(a, b, today));
  const groups = [
    { label: "Overdue", tone: "overdue", rows: filtered.filter((task) => getDueTone(task.due_date, today) === "overdue") },
    { label: "Due Today", tone: "today", rows: filtered.filter((task) => getDueTone(task.due_date, today) === "today") },
    { label: "Upcoming", tone: "upcoming", rows: filtered.filter((task) => getDueTone(task.due_date, today) === "upcoming") },
    { label: "Unscheduled", tone: "none", rows: filtered.filter((task) => getDueTone(task.due_date, today) === "none") }
  ].filter((group) => group.rows.length > 0);
  const nextOpenTask = openTasks.slice().sort((left, right) => compareCommandItems(left, right, today))[0];
  const criticalTask = openTasks.find((task) => task.priority === "Critical" || task.priority === "High");
  const unscheduledCount = openTasks.filter((task) => !task.due_date).length;

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Due queue"
        title="Follow-Ups"
        detail="One command center for relationship, application, research, and proof-bank tasks."
        actions={<button className="primary-button" onClick={onCreate}>Add Task</button>}
      />
      <MetricStrip
        items={[
          { label: "Overdue", value: overdueCount, tone: overdueCount > 0 ? "red" : "green" },
          { label: "Today", value: todayCount, tone: "orange" },
          { label: "Upcoming", value: upcomingCount, tone: "blue" },
          { label: "Open", value: openTasks.length, tone: "gold" }
        ]}
      />
      <InsightBoard
        items={[
          {
            eyebrow: "Next action",
            title: nextOpenTask?.title ?? "No open task",
            detail: nextOpenTask ? `${nextOpenTask.task_type} linked to ${nextOpenTask.linkedCompanyName || nextOpenTask.linkedContactName || nextOpenTask.linkedApplicationTitle || "PostGradOS"}.` : "Follow-up queue is clear.",
            meta: nextOpenTask ? duePhrase(nextOpenTask.due_date) : "Clear",
            tone: nextOpenTask ? getDueTone(nextOpenTask.due_date, today) : "green"
          },
          {
            eyebrow: "Priority pressure",
            title: criticalTask?.title ?? "No high-priority pressure",
            detail: criticalTask ? `${criticalTask.priority} task due ${duePhrase(criticalTask.due_date)}.` : "No open Critical or High priority task in the queue.",
            meta: criticalTask?.priority ?? "Stable",
            tone: criticalTask ? priorityTone(criticalTask.priority) : "green"
          },
          {
            eyebrow: "Scheduling quality",
            title: `${unscheduledCount} unscheduled open tasks`,
            detail: unscheduledCount > 0 ? "Put dates on loose work so Mission Control can rank it correctly." : "All open work has a due date.",
            meta: unscheduledCount > 0 ? "Needs dates" : "Clean",
            tone: unscheduledCount > 0 ? "orange" : "green"
          }
        ]}
      />
      <section className="panel">
        <FilterBar query={query} onQuery={setQuery} placeholder="Search tasks and linked records">
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {["All", ...taskStatuses].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <select value={due} onChange={(event) => setDue(event.target.value)}>
            {["All", "Overdue", "Today", "Upcoming", "No date"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </FilterBar>
        <div className="move-list">
          {groups.map((group) => (
            <div className="task-group" key={group.label}>
              <div className="task-group-header">
                <span className="eyebrow">{group.label}</span>
                <Badge value={group.rows.length} tone={group.tone} />
              </div>
              {group.rows.map((task) => {
                const tone = getDueTone(task.due_date, today);
                return (
                  <div className={classNames("move-row", tone === "overdue" && task.status === "Open" && "is-overdue")} key={task.id}>
                    <span className="rank">{formatDate(task.due_date)}</span>
                    <button className="row-main" onClick={() => onEdit(task)}>
                      <strong>{task.title}</strong>
                      <LinkedEntity task={task} />
                    </button>
                    <div className="row-badges">
                      <Badge value={task.priority} tone={priorityTone(task.priority)} />
                      <Badge value={task.status} tone={statusTone(task.status)} />
                      {task.status === "Open" ? (
                        <>
                          <button className="mini-button" onClick={() => onSnooze(task)}>
                            Snooze
                          </button>
                          <button className="mini-button" onClick={() => onComplete(task)}>
                            Done
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          {filtered.length === 0 ? <EmptyState title="No matching follow-ups" detail="Create a task or clear filters." /> : null}
        </div>
      </section>
    </div>
  );
}

function ResumeBankPage({ data }: { data: AppDataSnapshot }) {
  const linkedResumes = data.resumeVersions.filter((resume) => resume.file_path).length;
  const storyCount = data.interviewStories.length;
  const topStories = data.interviewStories.slice(0, 4);
  const primaryResume = data.resumeVersions.find((resume) => resume.target_lane.includes("Industrial")) ?? data.resumeVersions[0];
  const strongestStory = data.interviewStories[0];
  return (
    <div className="page-stack">
      <PageHeader eyebrow="Proof" title="Resume Bank" detail="Lightweight proof-bank surface for lane-specific resumes and STAR stories." />
      <MetricStrip
        items={[
          { label: "Resume versions", value: data.resumeVersions.length, tone: "blue" },
          { label: "Linked files", value: linkedResumes, tone: linkedResumes > 0 ? "green" : "orange" },
          { label: "STAR stories", value: storyCount, tone: "gold" },
          { label: "Planned banks", value: "Bullets / templates", tone: "neutral" }
        ]}
      />
      <InsightBoard
        items={[
          {
            eyebrow: "Primary resume",
            title: primaryResume?.name ?? "No resume version",
            detail: primaryResume ? `${primaryResume.target_lane}. ${primaryResume.notes}` : "Add resume versions to anchor interview and application prep.",
            meta: primaryResume?.file_path ? "Linked" : "Path needed",
            tone: primaryResume?.file_path ? "green" : "orange"
          },
          {
            eyebrow: "Best proof story",
            title: strongestStory?.title ?? "No STAR story",
            detail: strongestStory ? `${strongestStory.skill_shown} / best for ${strongestStory.best_used_for || "general prep"}.` : "Seed or add STAR stories before live interviews.",
            meta: strongestStory ? "Interview proof" : "Empty",
            tone: strongestStory ? "gold" : "blue"
          },
          {
            eyebrow: "Honest scope",
            title: "Writable proof bank is planned",
            detail: "Current phase indexes seeded resumes and stories; bullet-bank editing is intentionally labeled future work.",
            meta: "Planned",
            tone: "neutral"
          }
        ]}
      />
      <section className="two-column">
        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Resume versions</span>
              <h2>Local Draft Index</h2>
            </div>
          </div>
          <div className="compact-list">
            {data.resumeVersions.map((resume) => (
              <div className="compact-row" key={resume.id}>
                <div>
                  <strong>{resume.name}</strong>
                  <span>{resume.target_lane}</span>
                  <span>{resume.notes}</span>
                </div>
                <Badge value={resume.file_path ? "Linked" : "Path needed"} tone={resume.file_path ? "green" : "orange"} />
              </div>
            ))}
            {data.resumeVersions.length === 0 ? <EmptyState title="No resume versions" detail="Track lane-specific versions before interview prep." /> : null}
          </div>
        </article>
        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Interview proof</span>
              <h2>STAR Stories</h2>
            </div>
          </div>
          <div className="story-list">
            {topStories.map((story) => (
              <div className="story-card" key={story.id}>
                <strong>{story.title}</strong>
                <span>{story.skill_shown}</span>
                <p>{story.result}</p>
                <Badge value={story.best_used_for || "General prep"} tone="gold" />
              </div>
            ))}
            {topStories.length === 0 ? <EmptyState title="No interview stories" detail="Add STAR stories before live interview cycles." /> : null}
          </div>
        </article>
      </section>
      <section className="signal-grid">
        <SignalCard eyebrow="Implemented now" title="Resume versions and STAR stories" detail="Seeded and visible in the local database for demo prep." tone="green" />
        <SignalCard eyebrow="Planned next" title="Bullet bank, answers, and templates" detail="Not yet writable in this phase, so the UI labels them honestly as planned." tone="blue" />
        <SignalCard eyebrow="Operating rule" title="Keep files local" detail="Paths can point to private local files; no resumes are uploaded or synced." tone="gold" />
      </section>
    </div>
  );
}

function WeeklyPlanPage({ data }: { data: AppDataSnapshot }) {
  const average = data.weeklyPlan.goals.length === 0 ? 0 : Math.round(data.weeklyPlan.goals.reduce((sum, goal) => sum + percentOf(goal.actual, goal.goal), 0) / data.weeklyPlan.goals.length);
  const completedGoals = data.weeklyPlan.goals.filter((goal) => percentOf(goal.actual, goal.goal) >= 100).length;
  const behindGoal = data.weeklyPlan.goals
    .filter((goal) => percentOf(goal.actual, goal.goal) < 70)
    .sort((left, right) => percentOf(left.actual, left.goal) - percentOf(right.actual, right.goal))[0];
  const strongestGoal = [...data.weeklyPlan.goals].sort((left, right) => percentOf(right.actual, right.goal) - percentOf(left.actual, left.goal))[0];
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Execution"
        title="Weekly Plan"
        detail={`${formatDate(data.weeklyPlan.week_start_date)} through ${formatDate(data.weeklyPlan.week_end_date)}`}
      />
      <MetricStrip
        items={[
          { label: "Average pace", value: `${average}%`, tone: "gold" },
          { label: "Goals hit", value: `${completedGoals}/${data.weeklyPlan.goals.length}`, tone: completedGoals > 0 ? "green" : "orange" },
          { label: "Open follow-ups", value: data.tasks.filter((task) => task.status === "Open").length, tone: "blue" },
          { label: "Active apps", value: data.applications.filter((application) => isOpenPipelineStatus(application.status)).length, tone: "green" }
        ]}
      />
      <InsightBoard
        items={[
          {
            eyebrow: "Week health",
            title: `${average}% average pace`,
            detail: completedGoals === data.weeklyPlan.goals.length ? "All tracked weekly goals are at or above plan." : `${completedGoals} goals are already at target.`,
            meta: `${completedGoals}/${data.weeklyPlan.goals.length}`,
            tone: average >= 80 ? "green" : average >= 50 ? "gold" : "orange"
          },
          {
            eyebrow: "Biggest gap",
            title: behindGoal?.label ?? "No weak goal",
            detail: behindGoal ? `${behindGoal.actual}/${behindGoal.goal} completed. This is the best place to add a task.` : "No weekly goal is below 70% pace.",
            meta: behindGoal ? `${percentOf(behindGoal.actual, behindGoal.goal)}%` : "Clean",
            tone: behindGoal ? "orange" : "green"
          },
          {
            eyebrow: "Best progress",
            title: strongestGoal?.label ?? "No goals loaded",
            detail: strongestGoal ? `${strongestGoal.actual}/${strongestGoal.goal} completed.` : "Weekly goals will appear after the database seed loads.",
            meta: strongestGoal ? `${percentOf(strongestGoal.actual, strongestGoal.goal)}%` : "Empty",
            tone: strongestGoal?.tone ?? "neutral"
          }
        ]}
      />
      <section className="goal-grid">
        {data.weeklyPlan.goals.map((goal) => {
          const pct = percentOf(goal.actual, goal.goal);
          return (
            <article className="goal-card" key={goal.label}>
              <div>
                <span className="eyebrow">{goal.label}</span>
                <strong>
                  {goal.actual}/{goal.goal}
                </strong>
              </div>
              <ProgressMeter value={pct} tone={goal.tone} />
              <Badge value={`${pct}%`} tone={goal.tone} />
            </article>
          );
        })}
      </section>
      <section className="panel">
        <span className="eyebrow">Notes</span>
        <p className="muted-paragraph">{data.weeklyPlan.notes}</p>
      </section>
    </div>
  );
}

function ExportsPage({ data }: { data: AppDataSnapshot }) {
  const topCompanies = data.companies.slice(0, 5);
  const openTasks = data.tasks.filter((task) => task.status === "Open");
  const exportReadyItems = topCompanies.length + openTasks.length + data.applications.filter((application) => isOpenPipelineStatus(application.status)).length;
  const preview = [
    "# PostGradOS Weekly Export Preview",
    "",
    `Generated from ${data.companies.length} companies, ${data.contacts.length} contacts, ${data.applications.length} applications, and ${data.tasks.length} tasks.`,
    "",
    "## Priority Targets",
    ...topCompanies.map((company) => `- ${company.name}: ${company.next_action || "No next action logged"}`),
    "",
    "## Open Follow-Ups",
    ...openTasks.slice(0, 6).map((task) => `- ${formatDate(task.due_date)} - ${task.title}`)
  ].join("\n");

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Markdown" title="Exports" detail="Functional preview only. Full Obsidian export stays in a later phase." />
      <InsightBoard
        items={[
          {
            eyebrow: "Demo export",
            title: `${exportReadyItems} records summarized`,
            detail: "Preview is generated from local SQLite state and is safe to show as a weekly operating brief.",
            meta: "Markdown",
            tone: "green"
          },
          {
            eyebrow: "Boundary",
            title: "No filesystem writes yet",
            detail: "Obsidian folder writes and overwrite protection remain planned, so this screen stays honest.",
            meta: "Preview only",
            tone: "orange"
          },
          {
            eyebrow: "Data included",
            title: `${topCompanies.length} priority firms`,
            detail: `${openTasks.length} open moves and active application context are included in the preview.`,
            meta: "Local",
            tone: "gold"
          }
        ]}
      />
      <section className="signal-grid">
        <SignalCard eyebrow="Available now" title="Export Preview" detail="A readable Markdown weekly brief generated from local companies, contacts, applications, and tasks." tone="green" />
        <SignalCard eyebrow="Planned" title="Write to Obsidian vault" detail="Folder writes, backlinks, and overwrite protection are intentionally future work." tone="blue" />
        <SignalCard eyebrow="Included records" title={`${data.companies.length} companies / ${openTasks.length} open moves`} detail="Preview data is safe for demo and contains no private credentials." tone="gold" />
      </section>
      <section className="panel">
        <pre className="markdown-preview">{preview}</pre>
      </section>
    </div>
  );
}

function SettingsPage({
  settings,
  onSave
}: {
  settings: SettingsSnapshot;
  onSave: (payload: EntityPayload) => Promise<void>;
}) {
  const [draft, setDraft] = useState(settings);
  useEffect(() => setDraft(settings), [settings]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave(draft);
  }
  return (
    <div className="page-stack">
      <PageHeader eyebrow="Local paths" title="Settings" detail="Local-only configuration. No auth, cloud sync, scraping, or external services." />
      <InsightBoard
        items={[
          {
            eyebrow: "Runtime status",
            title: "Local database resolved",
            detail: settings.databasePath || "Database path is resolved by Electron after startup.",
            meta: "sql.js",
            tone: "green"
          },
          {
            eyebrow: "Export target",
            title: settings.obsidianVaultPath || "No Obsidian path set",
            detail: settings.obsidianVaultPath ? "Path is saved for planned Markdown export workflows." : "Set this when the export writer is implemented.",
            meta: settings.obsidianVaultPath ? "Configured" : "Optional",
            tone: settings.obsidianVaultPath ? "blue" : "neutral"
          },
          {
            eyebrow: "Backup target",
            title: settings.backupFolder || "No backup folder set",
            detail: settings.backupFolder ? "Captured for later backup workflows; no automated restore runs yet." : "Backup automation is still planned.",
            meta: settings.backupFolder ? "Configured" : "Planned",
            tone: settings.backupFolder ? "gold" : "orange"
          }
        ]}
      />
      <section className="signal-grid">
        <SignalCard eyebrow="Runtime" title="SQLite local database" detail={settings.databasePath || "Database path is resolved by Electron at runtime."} tone="green" />
        <SignalCard eyebrow="Boundary" title="No cloud account required" detail="All current writes stay on this machine through the preload API." tone="blue" />
        <SignalCard eyebrow="Planned" title="Backup and restore" detail="Backup folder is captured now; automated restore remains future work." tone="gold" />
      </section>
      <section className="panel form-panel">
        <form onSubmit={submit}>
          <label>
            <span>Database path</span>
            <input value={draft.databasePath} readOnly />
          </label>
          <label>
            <span>Obsidian vault export path</span>
            <input value={draft.obsidianVaultPath} onChange={(event) => setDraft({ ...draft, obsidianVaultPath: event.target.value })} />
          </label>
          <label>
            <span>Backup folder</span>
            <input value={draft.backupFolder} onChange={(event) => setDraft({ ...draft, backupFolder: event.target.value })} />
          </label>
          <label>
            <span>Default city focus</span>
            <input value={draft.defaultCityFocus} onChange={(event) => setDraft({ ...draft, defaultCityFocus: event.target.value })} />
          </label>
          <label>
            <span>Default role lane</span>
            <input value={draft.defaultRoleLane} onChange={(event) => setDraft({ ...draft, defaultRoleLane: event.target.value })} />
          </label>
          <div className="form-actions">
            <button className="primary-button" type="submit">
              Save Settings
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function DetailPanel({
  data,
  selected,
  onClose,
  onEdit,
  onAddInteraction,
  onCreateApplication,
  onCreateTask
}: {
  data: AppDataSnapshot;
  selected: SelectedState;
  onClose: () => void;
  onEdit: (modal: ModalState) => void;
  onAddInteraction: (seed?: Partial<Interaction>) => void;
  onCreateApplication: (seed?: Partial<Application>) => void;
  onCreateTask: (seed?: Partial<Task>) => void;
}) {
  if (!selected) {
    return null;
  }

  const company = selected.kind === "company" ? companyById(data, selected.id) : null;
  const roleTarget = selected.kind === "roleTarget" ? roleTargetById(data, selected.id) : null;
  const contact = selected.kind === "contact" ? contactById(data, selected.id) : null;
  const application = selected.kind === "application" ? applicationById(data, selected.id) : null;
  const task = selected.kind === "task" ? data.tasks.find((item) => item.id === selected.id) ?? null : null;
  const interaction = selected.kind === "interaction" ? data.interactions.find((item) => item.id === selected.id) ?? null : null;

  const relatedInteractions = data.interactions
    .filter((item) => {
      if (company) return item.company_id === company.id;
      if (contact) return item.contact_id === contact.id;
      if (application) return item.application_id === application.id;
      return false;
    })
    .slice(0, 8);
  const relatedTasks = data.tasks
    .filter((item) => {
      if (company) return item.linked_company_id === company.id;
      if (contact) return item.linked_contact_id === contact.id;
      if (application) return item.linked_application_id === application.id;
      return false;
    })
    .slice(0, 6);

  const title = company?.name ?? roleTarget?.title ?? contact?.name ?? application?.role_title ?? task?.title ?? interaction?.summary ?? "Record";
  const subtitle = company?.category ?? roleTarget?.lane ?? contact?.companyName ?? application?.companyName ?? task?.task_type ?? interaction?.interaction_type ?? "";

  return (
    <aside className="detail-panel">
      <div className="detail-header">
          <div>
          <span className="eyebrow">{selected.kind === "roleTarget" ? "role target" : selected.kind}</span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Close detail panel">
          X
        </button>
      </div>

      {company ? (
        <>
          <div className="metric-row">
            <Badge value={company.priority} tone={priorityTone(company.priority)} />
            <Badge value={company.status} tone={statusTone(company.status)} />
            <Badge value={`${company.fit_score} fit`} tone="blue" />
          </div>
          <p>{company.notes || "No notes logged."}</p>
          <DetailGrid
            items={[
              { label: "Category", value: company.category },
              { label: "City / market", value: company.city_focus || "Unassigned" },
              { label: "Role lanes", value: company.role_lanes || "Unassigned" },
              { label: "Next action", value: company.next_action || "No next action logged" },
              { label: "Source", value: company.source_group || "Manual" },
              { label: "Source note", value: company.source_note || "No source note" }
            ]}
          />
          <div className="detail-actions">
            <button className="secondary-button" onClick={() => onEdit({ kind: "company", mode: "edit", record: company })}>
              Edit Company
            </button>
            <button className="secondary-button" onClick={() => onCreateTask({ linked_company_id: company.id, linkedCompanyName: company.name, title: `Research ${company.name} hiring path`, task_type: "Research", priority: "Medium", status: "Open" })}>
              Create Task
            </button>
            <button className="secondary-button" onClick={() => onAddInteraction({ company_id: company.id, companyName: company.name })}>
              Log Interaction
            </button>
          </div>
          <MiniSection title="Linked Contacts" items={data.contacts.filter((item) => item.company_id === company.id).map((item) => `${item.name} - W${item.warmth_score}`)} />
          <MiniSection title="Applications" items={data.applications.filter((item) => item.company_id === company.id).map((item) => `${item.role_title} - ${item.status}`)} />
          <MiniSection title="Linked Role Targets" items={data.roleTargets.filter((item) => item.target_company_id === company.id).map((item) => `${item.title} - ${item.status}`)} />
          <MiniSection title="Open Tasks" items={data.tasks.filter((item) => item.linked_company_id === company.id && item.status === "Open").map((item) => `${item.title} - ${formatDate(item.due_date)}`)} />
        </>
      ) : null}

      {roleTarget ? (
        <>
          <div className="metric-row">
            <Badge value={roleTarget.priority} tone={priorityTone(roleTarget.priority)} />
            <Badge value={roleTarget.status} tone={statusTone(roleTarget.status)} />
            <Badge value={roleTarget.source_group || "Manual"} tone="blue" />
          </div>
          <p>{roleTarget.notes || "No notes logged."}</p>
          <DetailGrid
            items={[
              { label: "Lane / category", value: roleTarget.lane },
              { label: "Linked company", value: roleTarget.targetCompanyName || "Unassigned" },
              { label: "Source note", value: roleTarget.source_note || "No source note" },
              { label: "Updated", value: formatDate(roleTarget.updated_at.slice(0, 10)) }
            ]}
          />
          <div className="detail-actions">
            <button className="secondary-button" onClick={() => onEdit({ kind: "roleTarget", mode: "edit", record: roleTarget })}>
              Edit Role Target
            </button>
            <button
              className="secondary-button"
              onClick={() =>
                onCreateApplication({
                  company_id: roleTarget.target_company_id ?? data.companies[0]?.id ?? "",
                  companyName: roleTarget.targetCompanyName,
                  role_title: roleTarget.title,
                  role_lane: roleTarget.lane,
                  location: "Dallas, TX",
                  status: "Saved",
                  probability_score: roleTarget.priority === "A" ? 45 : 30,
                  notes: `Created from role target: ${roleTarget.title}.`
                })
              }
              disabled={!roleTarget.target_company_id && data.companies.length === 0}
            >
              Create Application
            </button>
            <button
              className="secondary-button"
              onClick={() =>
                onCreateTask({
                  title: `Research ${roleTarget.title} path${roleTarget.targetCompanyName ? ` at ${roleTarget.targetCompanyName}` : ""}`,
                  task_type: "Role Research",
                  priority: roleTarget.priority === "A" ? "High" : "Medium",
                  status: "Open",
                  linked_company_id: roleTarget.target_company_id,
                  linkedCompanyName: roleTarget.targetCompanyName,
                  notes: `Created from role target lane: ${roleTarget.lane}.`
                })
              }
            >
              Create Task
            </button>
          </div>
          <MiniSection title="Applications In This Lane" items={data.applications.filter((item) => item.role_lane === roleTarget.lane || item.role_title === roleTarget.title).map((item) => `${item.role_title} - ${item.companyName} - ${item.status}`)} />
        </>
      ) : null}

      {contact ? (
        <>
          <div className="metric-row">
            <Badge value={`W${contact.warmth_score}`} tone={relationshipTone(contact.warmth_score)} />
            <Badge value={`Referral ${contact.referral_potential}/5`} tone="blue" />
            <Badge value={formatDate(contact.next_touch_date)} tone={getDueTone(contact.next_touch_date, todayIso())} />
          </div>
          <p>{contact.notes || "No notes logged."}</p>
          <div className="detail-actions">
            <button className="secondary-button" onClick={() => onEdit({ kind: "contact", mode: "edit", record: contact })}>
              Edit Contact
            </button>
            <button className="secondary-button" onClick={() => onAddInteraction({ contact_id: contact.id, contactName: contact.name, company_id: contact.company_id, companyName: contact.companyName })}>
              Log Interaction
            </button>
          </div>
          <MiniSection title="Contact Discipline" items={[`Last touch: ${formatDate(contact.last_touch_date)}`, `Next touch: ${formatDate(contact.next_touch_date)}`, `${contact.openTasksCount} open tasks / ${contact.interactionsCount} interactions`]} />
        </>
      ) : null}

      {application ? (
        <>
          <div className="metric-row">
            <Badge value={application.status} tone={statusTone(application.status)} />
            <Badge value={`${application.probability_score}%`} tone="gold" />
            <Badge value={formatDate(application.next_follow_up_date)} tone={getDueTone(application.next_follow_up_date, todayIso())} />
          </div>
          <p>{application.notes || "No notes logged."}</p>
          <div className="detail-actions">
            <button className="secondary-button" onClick={() => onEdit({ kind: "application", mode: "edit", record: application })}>
              Edit Application
            </button>
            <button className="secondary-button" onClick={() => onAddInteraction({ application_id: application.id, applicationTitle: application.role_title, company_id: application.company_id, companyName: application.companyName })}>
              Log Interaction
            </button>
          </div>
          <MiniSection title="Process Context" items={[`Referral: ${application.referralContactName || "No referral logged"}`, `Lane: ${application.role_lane}`, `${application.openTasksCount} open tasks / ${application.interactionsCount} interactions`]} />
        </>
      ) : null}

      {task ? (
        <>
          <div className="metric-row">
            <Badge value={task.priority} tone={priorityTone(task.priority)} />
            <Badge value={task.status} tone={statusTone(task.status)} />
            <Badge value={formatDate(task.due_date)} tone={getDueTone(task.due_date, todayIso())} />
          </div>
          <p>{task.notes || "No notes logged."}</p>
          <button className="secondary-button" onClick={() => onEdit({ kind: "task", mode: "edit", record: task })}>
            Edit Task
          </button>
        </>
      ) : null}

      {interaction ? (
        <>
          <div className="metric-row">
            <Badge value={interaction.interaction_type} tone="blue" />
            <Badge value={formatDate(interaction.follow_up_date)} tone={getDueTone(interaction.follow_up_date, todayIso())} />
          </div>
          <p>{interaction.summary}</p>
          <button className="secondary-button" onClick={() => onEdit({ kind: "interaction", mode: "edit", record: interaction })}>
            Edit Interaction
          </button>
        </>
      ) : null}

      {relatedInteractions.length > 0 ? (
        <div className="timeline">
          <span className="eyebrow">Timeline</span>
          {relatedInteractions.map((item) => (
            <button className="timeline-item" key={item.id} onClick={() => onEdit({ kind: "interaction", mode: "edit", record: item })}>
              <strong>{item.interaction_type}</strong>
              <span>{formatDate(item.date)}</span>
              <p>{item.summary}</p>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState title="No interaction timeline" detail="Log a call, email, LinkedIn touch, or coffee chat." />
      )}

      {relatedTasks.length > 0 ? (
        <div className="timeline">
          <span className="eyebrow">Open Work</span>
          {relatedTasks.map((item) => (
            <button className="timeline-item" key={item.id} onClick={() => onEdit({ kind: "task", mode: "edit", record: item })}>
              <strong>{item.title}</strong>
              <span>{formatDate(item.due_date)} / {item.priority}</span>
              <p>{item.notes || item.task_type}</p>
            </button>
          ))}
        </div>
      ) : null}
    </aside>
  );
}

function MiniSection({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="mini-section">
      <span className="eyebrow">{title}</span>
      {items.length === 0 ? <p>No linked records.</p> : items.map((item) => <p key={item}>{item}</p>)}
    </div>
  );
}

function DetailGrid({ items }: { items: Array<{ label: string; value: string }> }) {
  return (
    <div className="detail-field-grid">
      {items.map((item) => (
        <div className="detail-field" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  );
}

function Field({ label, name, defaultValue = "", type = "text", required = false }: { label: string; name: string; defaultValue?: string | number | null; type?: string; required?: boolean }) {
  return (
    <label>
      <span>{label}</span>
      <input name={name} defaultValue={defaultValue ?? ""} type={type} required={required} />
    </label>
  );
}

function SelectField({ label, name, value, options, required = false }: { label: string; name: string; value?: string | null; options: string[]; required?: boolean }) {
  return (
    <label>
      <span>{label}</span>
      <select name={name} defaultValue={value ?? ""} required={required}>
        {options.map((option) => (
          <option key={option} value={option === "None" ? "" : option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function EntitySelectField({
  label,
  name,
  value,
  options,
  includeNone = true,
  required = false
}: {
  label: string;
  name: string;
  value?: string | null;
  options: Array<{ value: string; label: string }>;
  includeNone?: boolean;
  required?: boolean;
}) {
  return (
    <label>
      <span>{label}</span>
      <select name={name} defaultValue={value ?? ""} required={required}>
        {includeNone ? <option value="">None</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function EntityModal({
  modal,
  data,
  onClose,
  onSave,
  onDelete
}: {
  modal: ModalState;
  data: AppDataSnapshot;
  onClose: () => void;
  onSave: (modal: ModalState, payload: EntityPayload) => Promise<void>;
  onDelete: (modal: ModalState) => Promise<void>;
}) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload: EntityPayload = {};
    for (const [key, value] of formData.entries()) {
      payload[key] = String(value);
    }
    await onSave(modal, payload);
  }

  return (
    <div className="modal-backdrop">
      <section className="modal">
        <div className="detail-header">
          <div>
            <span className="eyebrow">{modal.mode}</span>
            <h2>{modal.mode === "create" ? `Add ${entityLabels[modal.kind]}` : `Edit ${entityLabels[modal.kind]}`}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close modal">
            X
          </button>
        </div>
        <form className="entity-form" onSubmit={submit}>
          {renderFormFields(modal, data)}
          <div className="form-actions">
            {modal.mode === "edit" ? (
              <button className="danger-button" type="button" onClick={() => void onDelete(modal)}>
                Delete
              </button>
            ) : null}
            <button className="secondary-button" type="button" onClick={onClose}>
              Cancel
            </button>
            <button className="primary-button" type="submit">
              Save
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function renderFormFields(modal: ModalState, data: AppDataSnapshot) {
  if (modal.kind === "company") {
    const record = modal.record;
    return (
      <>
        <Field label="Company name" name="name" defaultValue={record?.name} required />
        <Field label="Category" name="category" defaultValue={record?.category ?? "Brokerage / Investment Sales"} required />
        <SelectField label="Priority" name="priority" value={record?.priority ?? "A"} options={companyPriorities} />
        <SelectField label="Status" name="status" value={record?.status ?? "Target"} options={companyStatuses} />
        <Field label="City focus" name="city_focus" defaultValue={record?.city_focus ?? "DFW"} />
        <Field label="Role lanes" name="role_lanes" defaultValue={record?.role_lanes} />
        <Field label="Website" name="website" defaultValue={record?.website} />
        <Field label="Careers URL" name="careers_url" defaultValue={record?.careers_url} />
        <Field label="LinkedIn URL" name="linkedin_url" defaultValue={record?.linkedin_url} />
        <Field label="Fit score" name="fit_score" type="number" defaultValue={record?.fit_score ?? 70} />
        <Field label="Next action" name="next_action" defaultValue={record?.next_action} />
        <Field label="Source group" name="source_group" defaultValue={record?.source_group} />
        <Field label="Source note" name="source_note" defaultValue={record?.source_note} />
        <label className="span-2">
          <span>Notes</span>
          <textarea name="notes" defaultValue={record?.notes ?? ""} />
        </label>
      </>
    );
  }

  if (modal.kind === "roleTarget") {
    const record = modal.record;
    return (
      <>
        <Field label="Role title" name="title" defaultValue={record?.title} required />
        <Field label="Lane / category" name="lane" defaultValue={record?.lane ?? "Big National CRE Brokerages / Investment Sales"} required />
        <SelectField label="Priority" name="priority" value={record?.priority ?? "A"} options={companyPriorities} />
        <SelectField label="Status" name="status" value={record?.status ?? "Target"} options={roleTargetStatuses} />
        <EntitySelectField label="Linked company" name="target_company_id" value={record?.target_company_id ?? ""} options={data.companies.map((company) => ({ value: company.id, label: company.name }))} />
        <Field label="Source group" name="source_group" defaultValue={record?.source_group} />
        <Field label="Source note" name="source_note" defaultValue={record?.source_note} />
        <label className="span-2">
          <span>Notes</span>
          <textarea name="notes" defaultValue={record?.notes ?? ""} />
        </label>
      </>
    );
  }

  if (modal.kind === "contact") {
    const record = modal.record;
    return (
      <>
        <Field label="Name" name="name" defaultValue={record?.name} required />
        <EntitySelectField label="Company" name="company_id" value={record?.company_id ?? ""} options={data.companies.map((company) => ({ value: company.id, label: company.name }))} />
        <Field label="Title" name="title" defaultValue={record?.title} />
        <Field label="Email" name="email" defaultValue={record?.email} />
        <Field label="Phone" name="phone" defaultValue={record?.phone} />
        <Field label="LinkedIn URL" name="linkedin_url" defaultValue={record?.linkedin_url} />
        <SelectField label="Relationship type" name="relationship_type" value={record?.relationship_type ?? "Cold Outreach"} options={relationshipTypes} />
        <Field label="Warmth score" name="warmth_score" type="number" defaultValue={record?.warmth_score ?? 1} />
        <Field label="Referral potential" name="referral_potential" type="number" defaultValue={record?.referral_potential ?? 1} />
        <Field label="Last touch" name="last_touch_date" type="date" defaultValue={record?.last_touch_date} />
        <Field label="Next touch" name="next_touch_date" type="date" defaultValue={record?.next_touch_date} />
        <label className="span-2">
          <span>Notes</span>
          <textarea name="notes" defaultValue={record?.notes ?? ""} />
        </label>
      </>
    );
  }

  if (modal.kind === "application") {
    const record = modal.record;
    return (
      <>
        <Field label="Role title" name="role_title" defaultValue={record?.role_title} required />
        <EntitySelectField
          label="Company"
          name="company_id"
          value={record?.company_id ?? data.companies[0]?.id}
          options={data.companies.map((company) => ({ value: company.id, label: company.name }))}
          includeNone={false}
          required
        />
        <Field label="Location" name="location" defaultValue={record?.location ?? "Dallas, TX"} />
        <Field label="Role lane" name="role_lane" defaultValue={record?.role_lane ?? "Industrial Investment Sales"} required />
        <Field label="Application URL" name="application_url" defaultValue={record?.application_url} />
        <SelectField label="Status" name="status" value={record?.status ?? "Saved"} options={applicationStatuses} />
        <Field label="Date applied" name="date_applied" type="date" defaultValue={record?.date_applied} />
        <Field label="Next follow-up" name="next_follow_up_date" type="date" defaultValue={record?.next_follow_up_date} />
        <EntitySelectField label="Referral contact" name="referral_contact_id" value={record?.referral_contact_id ?? ""} options={data.contacts.map((contact) => ({ value: contact.id, label: `${contact.name} - ${contact.companyName}` }))} />
        <Field label="Probability score" name="probability_score" type="number" defaultValue={record?.probability_score ?? 30} />
        <label className="span-2">
          <span>Notes</span>
          <textarea name="notes" defaultValue={record?.notes ?? ""} />
        </label>
      </>
    );
  }

  if (modal.kind === "task") {
    const record = modal.record;
    return (
      <>
        <Field label="Task title" name="title" defaultValue={record?.title} required />
        <Field label="Task type" name="task_type" defaultValue={record?.task_type ?? "General"} />
        <Field label="Due date" name="due_date" type="date" defaultValue={record?.due_date} />
        <SelectField label="Priority" name="priority" value={record?.priority ?? "Medium"} options={taskPriorities} />
        <SelectField label="Status" name="status" value={record?.status ?? "Open"} options={taskStatuses} />
        <EntitySelectField label="Linked company" name="linked_company_id" value={record?.linked_company_id ?? ""} options={data.companies.map((company) => ({ value: company.id, label: company.name }))} />
        <EntitySelectField label="Linked contact" name="linked_contact_id" value={record?.linked_contact_id ?? ""} options={data.contacts.map((contact) => ({ value: contact.id, label: `${contact.name} - ${contact.companyName}` }))} />
        <EntitySelectField label="Linked application" name="linked_application_id" value={record?.linked_application_id ?? ""} options={data.applications.map((application) => ({ value: application.id, label: `${application.role_title} - ${application.companyName}` }))} />
        <label className="span-2">
          <span>Notes</span>
          <textarea name="notes" defaultValue={record?.notes ?? ""} />
        </label>
      </>
    );
  }

  const record = modal.record;
  return (
    <>
      <EntitySelectField label="Contact" name="contact_id" value={record?.contact_id ?? ""} options={data.contacts.map((contact) => ({ value: contact.id, label: `${contact.name} - ${contact.companyName}` }))} />
      <EntitySelectField label="Company" name="company_id" value={record?.company_id ?? ""} options={data.companies.map((company) => ({ value: company.id, label: company.name }))} />
      <EntitySelectField label="Application" name="application_id" value={record?.application_id ?? ""} options={data.applications.map((application) => ({ value: application.id, label: `${application.role_title} - ${application.companyName}` }))} />
      <SelectField label="Type" name="interaction_type" value={record?.interaction_type ?? "Email"} options={interactionTypes} />
      <Field label="Date" name="date" type="date" defaultValue={record?.date ?? todayIso()} required />
      <Field label="Follow-up date" name="follow_up_date" type="date" defaultValue={record?.follow_up_date} />
      <label className="span-2">
        <span>Summary</span>
        <textarea name="summary" defaultValue={record?.summary ?? ""} required />
      </label>
      <label className="span-2">
        <span>Next step</span>
        <textarea name="next_step" defaultValue={record?.next_step ?? ""} />
      </label>
    </>
  );
}

function selectedFromSearch(data: AppDataSnapshot | null, query: string): SearchSelection[] {
  if (!data || !query.trim()) return [];
  const results: SearchSelection[] = [];
  for (const company of data.companies.filter((item) => includesQuery([item.name, item.category, item.role_lanes], query)).slice(0, 3)) {
    results.push({ kind: "company", id: company.id });
  }
  for (const roleTarget of data.roleTargets.filter((item) => includesQuery([item.title, item.lane, item.targetCompanyName], query)).slice(0, 3)) {
    results.push({ kind: "roleTarget", id: roleTarget.id });
  }
  for (const contact of data.contacts.filter((item) => includesQuery([item.name, item.companyName, item.title], query)).slice(0, 3)) {
    results.push({ kind: "contact", id: contact.id });
  }
  for (const application of data.applications.filter((item) => includesQuery([item.role_title, item.companyName, item.role_lane], query)).slice(0, 3)) {
    results.push({ kind: "application", id: application.id });
  }
  return results.slice(0, 6);
}

export default function App() {
  const [activePage, setActivePage] = useState<PageKey>("mission");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [data, setData] = useState<AppDataSnapshot | null>(null);
  const [health, setHealth] = useState<HealthCheck | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [selected, setSelected] = useState<SelectedState>(null);
  const [globalQuery, setGlobalQuery] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError(null);
    try {
      const postgrad = getPostgradApi();
      const [healthResult, summaryResult, snapshotResult] = await Promise.all([
        postgrad.health.check(),
        postgrad.dashboard.getSummary(),
        postgrad.data.getSnapshot()
      ]);
      setHealth(healthResult);
      setSummary(summaryResult);
      setData(snapshotResult);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unknown local runtime error.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function mutate(label: string, action: () => Promise<unknown>) {
    setIsMutating(true);
    setError(null);
    try {
      await action();
      await loadData();
      setToast(label);
      window.setTimeout(() => setToast(null), 2600);
    } catch (mutationError) {
      setError(mutationError instanceof Error ? mutationError.message : "Local write failed.");
    } finally {
      setIsMutating(false);
    }
  }

  async function saveModal(current: ModalState, payload: EntityPayload) {
    const postgrad = getPostgradApi();
    await mutate("Record saved.", async () => {
      if (current.kind === "company") {
        current.mode === "create" ? await postgrad.companies.create(payload) : await postgrad.companies.update(requireRecord(current).id, payload);
      }
      if (current.kind === "roleTarget") {
        current.mode === "create" ? await postgrad.roleTargets.create(payload) : await postgrad.roleTargets.update(requireRecord(current).id, payload);
      }
      if (current.kind === "contact") {
        current.mode === "create" ? await postgrad.contacts.create(payload) : await postgrad.contacts.update(requireRecord(current).id, payload);
      }
      if (current.kind === "application") {
        current.mode === "create" ? await postgrad.applications.create(payload) : await postgrad.applications.update(requireRecord(current).id, payload);
      }
      if (current.kind === "task") {
        current.mode === "create" ? await postgrad.tasks.create(payload) : await postgrad.tasks.update(requireRecord(current).id, payload);
      }
      if (current.kind === "interaction") {
        current.mode === "create" ? await postgrad.interactions.create(payload) : await postgrad.interactions.update(requireRecord(current).id, payload);
      }
    });
    setModal(null);
  }

  async function deleteModal(current: ModalState) {
    if (current.mode !== "edit") return;
    const record = requireRecord(current);
    const postgrad = getPostgradApi();
    await mutate("Record deleted.", async () => {
      if (current.kind === "company") await postgrad.companies.delete(record.id);
      if (current.kind === "roleTarget") await postgrad.roleTargets.delete(record.id);
      if (current.kind === "contact") await postgrad.contacts.delete(record.id);
      if (current.kind === "application") await postgrad.applications.delete(record.id);
      if (current.kind === "task") await postgrad.tasks.delete(record.id);
      if (current.kind === "interaction") await postgrad.interactions.delete(record.id);
    });
    setModal(null);
    setSelected(null);
  }

  async function completeTask(task: Task) {
    await mutate("Task marked done.", () =>
      getPostgradApi().tasks.update(task.id, {
        ...task,
        status: "Done"
      })
    );
  }

  async function snoozeTask(task: Task) {
    await mutate("Task snoozed for 3 days.", () =>
      getPostgradApi().tasks.update(task.id, {
        ...task,
        status: "Snoozed",
        due_date: dateOffset(3)
      })
    );
  }

  async function saveSettings(payload: EntityPayload) {
    await mutate("Settings saved.", () => getPostgradApi().settings.update(payload));
  }

  function openInteraction(seed?: Partial<Interaction>) {
    setModal({
      kind: "interaction",
      mode: "create",
      record: seed
        ? {
            id: "",
            contact_id: seed.contact_id ?? null,
            company_id: seed.company_id ?? null,
            application_id: seed.application_id ?? null,
            contactName: seed.contactName ?? "",
            companyName: seed.companyName ?? "",
            applicationTitle: seed.applicationTitle ?? "",
            interaction_type: "Email",
            date: todayIso(),
            summary: "",
            next_step: "",
            follow_up_date: null,
            created_at: ""
          }
        : undefined
    });
  }

  function openApplication(seed?: Partial<Application>) {
    setModal({
      kind: "application",
      mode: "create",
      record: seed
        ? {
            id: "",
            company_id: seed.company_id ?? data?.companies[0]?.id ?? "",
            companyName: seed.companyName ?? "",
            role_title: seed.role_title ?? "",
            location: seed.location ?? "Dallas, TX",
            role_lane: seed.role_lane ?? "Industrial Investment Sales",
            application_url: "",
            status: seed.status ?? "Saved",
            date_applied: null,
            next_follow_up_date: null,
            referral_contact_id: null,
            referralContactName: "",
            probability_score: seed.probability_score ?? 30,
            notes: seed.notes ?? "",
            openTasksCount: 0,
            interactionsCount: 0
          }
        : undefined
    });
  }

  function openTask(seed?: Partial<Task>) {
    setModal({
      kind: "task",
      mode: "create",
      record: seed
        ? {
            id: "",
            title: seed.title ?? "",
            task_type: seed.task_type ?? "General",
            due_date: seed.due_date ?? null,
            priority: seed.priority ?? "Medium",
            status: seed.status ?? "Open",
            linked_company_id: seed.linked_company_id ?? null,
            linked_contact_id: seed.linked_contact_id ?? null,
            linked_application_id: seed.linked_application_id ?? null,
            linkedCompanyName: seed.linkedCompanyName ?? "",
            linkedContactName: seed.linkedContactName ?? "",
            linkedApplicationTitle: seed.linkedApplicationTitle ?? "",
            completed_at: null,
            source: "manual",
            notes: seed.notes ?? ""
          }
        : undefined
    });
  }

  const searchResults = useMemo(() => selectedFromSearch(data, globalQuery), [data, globalQuery]);

  function renderPage() {
    if (isLoading) return <LoadingPanel />;
    if (error && !data) return <ErrorState message={error} onRetry={loadData} />;
    if (!summary || !data) return <EmptyState title="No local data loaded" detail="The database snapshot is empty." />;

    if (activePage === "mission") {
      return (
        <MissionControl
          summary={summary}
          data={data}
          onEditTask={(task) => setModal({ kind: "task", mode: "edit", record: task })}
          onCompleteTask={completeTask}
          onCreateTask={() => setModal({ kind: "task", mode: "create" })}
          onSelect={setSelected}
        />
      );
    }
    if (activePage === "companies") {
      return <CompanyBank companies={data.companies} onCreate={() => setModal({ kind: "company", mode: "create" })} onEdit={(record) => setModal({ kind: "company", mode: "edit", record })} onSelect={(id) => setSelected({ kind: "company", id })} />;
    }
    if (activePage === "roleTargets") {
      return <RoleTargetsPage roleTargets={data.roleTargets} onCreate={() => setModal({ kind: "roleTarget", mode: "create" })} onEdit={(record) => setModal({ kind: "roleTarget", mode: "edit", record })} onSelect={(id) => setSelected({ kind: "roleTarget", id })} />;
    }
    if (activePage === "applications") {
      return <ApplicationsPage applications={data.applications} onCreate={() => setModal({ kind: "application", mode: "create" })} onEdit={(record) => setModal({ kind: "application", mode: "edit", record })} onSelect={(id) => setSelected({ kind: "application", id })} />;
    }
    if (activePage === "contacts") {
      return <ContactsPage contacts={data.contacts} onCreate={() => setModal({ kind: "contact", mode: "create" })} onEdit={(record) => setModal({ kind: "contact", mode: "edit", record })} onSelect={(id) => setSelected({ kind: "contact", id })} />;
    }
    if (activePage === "followups") {
      return <FollowUpsPage tasks={data.tasks} onCreate={() => setModal({ kind: "task", mode: "create" })} onEdit={(record) => setModal({ kind: "task", mode: "edit", record })} onComplete={completeTask} onSnooze={snoozeTask} />;
    }
    if (activePage === "resume") return <ResumeBankPage data={data} />;
    if (activePage === "weekly") return <WeeklyPlanPage data={data} />;
    if (activePage === "exports") return <ExportsPage data={data} />;
    return <SettingsPage settings={data.settings} onSave={saveSettings} />;
  }

  function labelForSelection(item: SearchSelection) {
    if (!data) return "";
    if (item.kind === "company") return companyById(data, item.id)?.name ?? "";
    if (item.kind === "roleTarget") return roleTargetById(data, item.id)?.title ?? "";
    if (item.kind === "contact") return contactById(data, item.id)?.name ?? "";
    if (item.kind === "application") return applicationById(data, item.id)?.role_title ?? "";
    return "";
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <span className="brand-mark">PG</span>
          <div>
            <strong>PostGradOS</strong>
            <span>CRE career command</span>
          </div>
        </div>
        <nav>
          {navigation.map((item) => (
            <button className={classNames("nav-item", activePage === item.key && "active")} key={item.key} onClick={() => setActivePage(item.key)}>
              <span>{item.label}</span>
              <small>{item.eyebrow}</small>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span>Local SQLite</span>
          <strong>{health?.companyCount ?? 0} companies</strong>
          <small>{health?.roleTargetCount ?? 0} roles / {health?.contactCount ?? 0} contacts / {health?.applicationCount ?? 0} apps</small>
        </div>
      </aside>

      <main className={classNames("main-shell", selected && "has-detail")}>
        <header className="topbar">
          <div className="search-shell">
            <span>Search</span>
            <input value={globalQuery} onChange={(event) => setGlobalQuery(event.target.value)} placeholder="Companies, contacts, roles" />
            {searchResults.length > 0 ? (
              <div className="search-popover">
                {searchResults.map((item) => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    onClick={() => {
                      setSelected(item);
                      setGlobalQuery("");
                    }}
                  >
                    <strong>{labelForSelection(item)}</strong>
                    <span>{item.kind}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="topbar-right">
            <span>{new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "numeric" }).format(new Date())}</span>
            <button className="secondary-button" onClick={() => void loadData()} disabled={isMutating}>
              Refresh
            </button>
          </div>
        </header>
        <div className="workspace">
          <div className="content-shell">
            {error ? <div className="toast error-toast">{error}</div> : null}
            {toast ? <div className="toast">{toast}</div> : null}
            {renderPage()}
          </div>
          {data ? (
            <DetailPanel
              data={data}
              selected={selected}
              onClose={() => setSelected(null)}
              onEdit={setModal}
              onAddInteraction={openInteraction}
              onCreateApplication={openApplication}
              onCreateTask={openTask}
            />
          ) : null}
        </div>
      </main>

      {modal && data ? <EntityModal modal={modal} data={data} onClose={() => setModal(null)} onSave={saveModal} onDelete={deleteModal} /> : null}
    </div>
  );
}

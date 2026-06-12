import { type FormEvent, useEffect, useMemo, useState } from "react";
import { getPostgradApi } from "./api";
import { compareCommandItems, getDueTone } from "./lib/dashboardRules";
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
  SettingsSnapshot,
  Task
} from "./types";

const navigation: Array<{ key: PageKey; label: string; eyebrow: string }> = [
  { key: "mission", label: "Mission Control", eyebrow: "Daily moves" },
  { key: "companies", label: "Companies", eyebrow: "Target bank" },
  { key: "applications", label: "Applications", eyebrow: "Pipeline" },
  { key: "contacts", label: "Contacts", eyebrow: "Network" },
  { key: "followups", label: "Follow-Ups", eyebrow: "Due queue" },
  { key: "resume", label: "Resume Bank", eyebrow: "Proof" },
  { key: "weekly", label: "Weekly Plan", eyebrow: "Execution" },
  { key: "exports", label: "Exports", eyebrow: "Markdown" },
  { key: "settings", label: "Settings", eyebrow: "Local paths" }
];

const companyPriorities = ["A", "B", "C", "Watchlist"];
const companyStatuses = ["Not Researched", "Researching", "Target", "Networked", "Applied", "Interviewing", "Rejected", "Paused", "Future Watchlist"];
const applicationStatuses = ["Saved", "Need Referral", "Applied", "Follow-Up Needed", "Phone Screen", "First Round", "Second Round", "Final Round", "Offer", "Rejected", "Paused"];
const taskPriorities = ["Critical", "High", "Medium", "Low"];
const taskStatuses = ["Open", "Done", "Snoozed", "Canceled"];
const relationshipTypes = ["STRIVE", "OU Alumni", "Delt", "Family Friend", "Cold Outreach", "Alumni", "Broker", "Recruiter", "Developer", "Investor", "Classmate", "Professor"];
const interactionTypes = ["Email", "Call", "LinkedIn", "Coffee Chat", "Meeting", "Thank-You Note", "Referral Ask", "Interview"];

type ModalState =
  | { kind: "company"; mode: "create" | "edit"; record?: Company }
  | { kind: "contact"; mode: "create" | "edit"; record?: Contact }
  | { kind: "application"; mode: "create" | "edit"; record?: Application }
  | { kind: "task"; mode: "create" | "edit"; record?: Task }
  | { kind: "interaction"; mode: "create" | "edit"; record?: Interaction };

type SelectedState = { kind: EntityKind; id: string } | null;
type SearchSelection = NonNullable<SelectedState>;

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
  const hotApplications = data.applications
    .filter((application) => !["Rejected", "Paused"].includes(application.status))
    .sort((a, b) => b.probability_score - a.probability_score)
    .slice(0, 4);

  return (
    <div className="page-stack">
      <section className="hero-strip">
        <div>
          <span className="eyebrow">PostGradOS</span>
          <h1>Mission Control</h1>
          <p>Local command center for today&apos;s recruiting moves.</p>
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
        <StatCard label="Gaps" value={summary.stats.companiesWithoutContacts} detail={`${summary.stats.staleContacts} stale contacts`} tone="purple" />
      </section>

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
                  <div className="move-row" key={move.id}>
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
                  <span>{status}</span>
                  <strong>{item.count}</strong>
                </div>
              );
            })}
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
                  <span>{application.companyName}</span>
                </div>
                <Badge value={`${application.probability_score}%`} tone={application.probability_score >= 60 ? "gold" : "blue"} />
              </button>
            ))}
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
                  <span>{contact.company}</span>
                </div>
                <Badge value={`W${contact.warmthScore}`} tone={relationshipTone(contact.warmthScore)} />
              </button>
            ))}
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
  const categories = useMemo(() => ["All", ...Array.from(new Set(companies.map((company) => company.category))).sort()], [companies]);
  const [category, setCategory] = useState("All");

  const filteredCompanies = useMemo(
    () =>
      companies.filter((company) => {
        const matchesQuery = includesQuery([company.name, company.category, company.role_lanes, company.city_focus, company.status, company.notes], query);
        const matchesPriority = priority === "All" || company.priority === priority;
        const matchesStatus = status === "All" || company.status === status;
        const matchesCategory = category === "All" || company.category === category;
        const matchesRelationship =
          relationshipFilter === "All" ||
          (relationshipFilter === "Has contacts" && company.contactsCount > 0) ||
          (relationshipFilter === "No contacts" && company.contactsCount === 0) ||
          (relationshipFilter === "Has application" && company.applicationsCount > 0) ||
          (relationshipFilter === "No application" && company.applicationsCount === 0);
        return matchesQuery && matchesPriority && matchesStatus && matchesCategory && matchesRelationship;
      }),
    [category, companies, priority, query, relationshipFilter, status]
  );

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
                  <td>{company.fit_score}</td>
                  <td>
                    <span>{company.contactsCount} contacts</span>
                    <span>{company.applicationsCount} apps</span>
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
  const filtered = applications.filter(
    (application) =>
      includesQuery([application.role_title, application.companyName, application.role_lane, application.location, application.notes], query) &&
      (status === "All" || application.status === status) &&
      (lane === "All" || application.role_lane === lane)
  );

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Pipeline"
        title="Applications"
        detail="Track every process from saved role through offer, with referral paths and next follow-up dates."
        actions={<button className="primary-button" onClick={onCreate}>Add Application</button>}
      />
      <section className="kanban-preview">
        {applicationStatuses.slice(0, 9).map((pipelineStatus) => {
          const count = applications.filter((application) => application.status === pipelineStatus).length;
          return (
            <div className="kanban-column" key={pipelineStatus}>
              <div>
                <strong>{pipelineStatus}</strong>
                <Badge value={count} tone={count > 0 ? statusTone(pipelineStatus) : "neutral"} />
              </div>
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
                  <td>{application.probability_score}%</td>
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
  const filtered = contacts.filter(
    (contact) =>
      includesQuery([contact.name, contact.companyName, contact.title, contact.relationship_type, contact.notes], query) &&
      (warmth === "All" || contact.warmth_score >= Number(warmth)) &&
      (relationship === "All" || contact.relationship_type === relationship)
  );

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Networking CRM"
        title="Contacts"
        detail="Relationship warmth, referral potential, next-touch discipline, and interaction history."
        actions={<button className="primary-button" onClick={onCreate}>Add Contact</button>}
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
                  <td>{contact.referral_potential}/5</td>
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
  onComplete
}: {
  tasks: Task[];
  onCreate: () => void;
  onEdit: (record: Task) => void;
  onComplete: (record: Task) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Open");
  const [due, setDue] = useState("All");
  const today = todayIso();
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

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Due queue"
        title="Follow-Ups"
        detail="One command center for relationship, application, research, and proof-bank tasks."
        actions={<button className="primary-button" onClick={onCreate}>Add Task</button>}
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
          {filtered.map((task) => {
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
                    <button className="mini-button" onClick={() => onComplete(task)}>
                      Done
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 ? <EmptyState title="No matching follow-ups" detail="Create a task or clear filters." /> : null}
        </div>
      </section>
    </div>
  );
}

function ResumeBankPage({ data }: { data: AppDataSnapshot }) {
  return (
    <div className="page-stack">
      <PageHeader eyebrow="Proof" title="Resume Bank" detail="Lightweight proof-bank surface for lane-specific resumes and STAR stories." />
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
                </div>
                <Badge value={resume.file_path ? "Linked" : "Path needed"} tone={resume.file_path ? "green" : "orange"} />
              </div>
            ))}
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
            {data.interviewStories.map((story) => (
              <div className="story-card" key={story.id}>
                <strong>{story.title}</strong>
                <span>{story.skill_shown}</span>
                <p>{story.result}</p>
                <Badge value={story.best_used_for || "General prep"} tone="gold" />
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}

function WeeklyPlanPage({ data }: { data: AppDataSnapshot }) {
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Execution"
        title="Weekly Plan"
        detail={`${formatDate(data.weeklyPlan.week_start_date)} through ${formatDate(data.weeklyPlan.week_end_date)}`}
      />
      <section className="goal-grid">
        {data.weeklyPlan.goals.map((goal) => {
          const pct = goal.goal === 0 ? 100 : Math.min(100, Math.round((goal.actual / goal.goal) * 100));
          return (
            <article className="goal-card" key={goal.label}>
              <div>
                <span className="eyebrow">{goal.label}</span>
                <strong>
                  {goal.actual}/{goal.goal}
                </strong>
              </div>
              <div className="progress-track">
                <span style={{ width: `${pct}%` }} />
              </div>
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
  const preview = [
    "# PostGradOS Weekly Export Preview",
    "",
    `Generated from ${data.companies.length} companies, ${data.contacts.length} contacts, ${data.applications.length} applications, and ${data.tasks.length} tasks.`,
    "",
    "## Priority Targets",
    ...topCompanies.map((company) => `- ${company.name}: ${company.next_action || "No next action logged"}`),
    "",
    "## Open Follow-Ups",
    ...data.tasks.filter((task) => task.status === "Open").slice(0, 6).map((task) => `- ${formatDate(task.due_date)} - ${task.title}`)
  ].join("\n");

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Markdown" title="Exports" detail="Functional preview only. Full Obsidian export stays in a later phase." />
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
  onAddInteraction
}: {
  data: AppDataSnapshot;
  selected: SelectedState;
  onClose: () => void;
  onEdit: (modal: ModalState) => void;
  onAddInteraction: (seed?: Partial<Interaction>) => void;
}) {
  if (!selected) {
    return null;
  }

  const company = selected.kind === "company" ? companyById(data, selected.id) : null;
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

  const title = company?.name ?? contact?.name ?? application?.role_title ?? task?.title ?? interaction?.summary ?? "Record";
  const subtitle = company?.category ?? contact?.companyName ?? application?.companyName ?? task?.task_type ?? interaction?.interaction_type ?? "";

  return (
    <aside className="detail-panel">
      <div className="detail-header">
        <div>
          <span className="eyebrow">{selected.kind}</span>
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
          <div className="detail-actions">
            <button className="secondary-button" onClick={() => onEdit({ kind: "company", mode: "edit", record: company })}>
              Edit Company
            </button>
            <button className="secondary-button" onClick={() => onAddInteraction({ company_id: company.id, companyName: company.name })}>
              Log Interaction
            </button>
          </div>
          <MiniSection title="Linked Contacts" items={data.contacts.filter((item) => item.company_id === company.id).map((item) => `${item.name} - W${item.warmth_score}`)} />
          <MiniSection title="Applications" items={data.applications.filter((item) => item.company_id === company.id).map((item) => `${item.role_title} - ${item.status}`)} />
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
            <h2>{modal.mode === "create" ? `Add ${modal.kind}` : `Edit ${modal.kind}`}</h2>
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
    if (activePage === "applications") {
      return <ApplicationsPage applications={data.applications} onCreate={() => setModal({ kind: "application", mode: "create" })} onEdit={(record) => setModal({ kind: "application", mode: "edit", record })} onSelect={(id) => setSelected({ kind: "application", id })} />;
    }
    if (activePage === "contacts") {
      return <ContactsPage contacts={data.contacts} onCreate={() => setModal({ kind: "contact", mode: "create" })} onEdit={(record) => setModal({ kind: "contact", mode: "edit", record })} onSelect={(id) => setSelected({ kind: "contact", id })} />;
    }
    if (activePage === "followups") {
      return <FollowUpsPage tasks={data.tasks} onCreate={() => setModal({ kind: "task", mode: "create" })} onEdit={(record) => setModal({ kind: "task", mode: "edit", record })} onComplete={completeTask} />;
    }
    if (activePage === "resume") return <ResumeBankPage data={data} />;
    if (activePage === "weekly") return <WeeklyPlanPage data={data} />;
    if (activePage === "exports") return <ExportsPage data={data} />;
    return <SettingsPage settings={data.settings} onSave={saveSettings} />;
  }

  function labelForSelection(item: SearchSelection) {
    if (!data) return "";
    if (item.kind === "company") return companyById(data, item.id)?.name ?? "";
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
          <small>{health?.contactCount ?? 0} contacts / {health?.applicationCount ?? 0} apps</small>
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
            />
          ) : null}
        </div>
      </main>

      {modal && data ? <EntityModal modal={modal} data={data} onClose={() => setModal(null)} onSave={saveModal} onDelete={deleteModal} /> : null}
    </div>
  );
}

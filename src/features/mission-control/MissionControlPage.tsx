import type { AppDataSnapshot, DashboardSummary, Task } from "../../types";
import type { SelectedState } from "../../app/appTypes";
import { applicationStatuses } from "../../app/formOptions";
import { compareCommandItems, getDueTone, isOpenPipelineStatus } from "../../lib/dashboardRules";
import { duePhrase, formatDate, todayIso } from "../../lib/dateUtils";
import { classNames, compactNumber, percentOf, priorityTone, relationshipTone, statusTone } from "../../lib/formatUtils";
import { Badge, EmptyState, InsightBoard, MetricStrip, ProgressMeter, SignalCard, StatCard } from "../../components";

export function MissionControlPage({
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
  const hasNoUserActivity = data.contacts.length === 0 && data.applications.length === 0 && data.tasks.length === 0 && data.interactions.length === 0;
  const urgentAction =
    overdueTasks[0]?.title ??
    todayTasks[0]?.title ??
    (hasNoUserActivity ? "Start by choosing 25 A-tier companies from the Company Bank." : summary.companyGaps[0]?.gap) ??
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
        <SignalCard
          eyebrow="Next best action"
          title={urgentAction}
          detail={hasNoUserActivity ? "Then add the first real networking contact only after actual outreach." : "Ranked from overdue tasks, today's queue, and coverage gaps."}
          tone={overdueTasks.length > 0 ? "red" : "green"}
        >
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
              : "Create your first application only after you find a real role worth tracking.",
            meta: bestApplication ? "Pipeline" : "Setup",
            tone: bestApplication ? "gold" : "blue"
          },
          {
            eyebrow: "Warmest relationship",
            title: bestRelationship ? bestRelationship.name : "No warm path logged",
            detail: bestRelationship
              ? `${bestRelationship.company} / W${bestRelationship.warmthScore} / next touch ${duePhrase(bestRelationship.nextTouchDate)}.`
              : "Add your first real networking contact after outreach, then score warmth and referral potential.",
            meta: bestRelationship ? "Network" : "CRM",
            tone: bestRelationship ? "green" : "orange"
          },
          {
            eyebrow: "Coverage risk",
            title: hasNoUserActivity ? "Use Role Targets to pick the lanes that matter" : topCoverageGap ? topCoverageGap.name : "Coverage clean",
            detail: hasNoUserActivity
              ? "Log interactions only after real calls, emails, LinkedIn touches, interviews, or referrals."
              : topCoverageGap
                ? topCoverageGap.gap
                : "A/B targets have contacts, application context, and next actions.",
            meta: hasNoUserActivity ? "Fresh start" : topCoverageGap ? `${topCoverageGap.fitScore} fit` : "Healthy",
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
              <EmptyState title="No open moves" detail="Pick top A-tier firms, add a real contact after outreach, or create an application when you find a real role." />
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
            {summary.pipeline.length === 0 ? <EmptyState title="No applications tracked" detail="Create your first application only after you find a real role." /> : null}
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
            {hotApplications.length === 0 ? <EmptyState title="No active applications" detail="Use Role Targets to decide which lanes matter before logging a real process." /> : null}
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
            {summary.warmRelationships.length === 0 ? <EmptyState title="No warm relationships" detail="Add your first real networking contact after actual outreach." /> : null}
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


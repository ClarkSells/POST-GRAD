import { useState } from "react";
import type { Task } from "../../types";
import { taskStatuses } from "../../app/formOptions";
import { compareCommandItems, getDueTone } from "../../lib/dashboardRules";
import { duePhrase, formatDate, todayIso } from "../../lib/dateUtils";
import { classNames, includesQuery, priorityTone, statusTone } from "../../lib/formatUtils";
import { Badge, EmptyState, FilterBar, InsightBoard, MetricStrip, PageHeader } from "../../components";

export function LinkedEntity({ task }: { task: Task }) {
  const text = task.linkedCompanyName || task.linkedContactName || task.linkedApplicationTitle || "PostGradOS";
  return <span>{text}</span>;
}


export function FollowUpsPage({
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


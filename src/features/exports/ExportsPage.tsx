import type { AppDataSnapshot } from "../../types";
import { isOpenPipelineStatus } from "../../lib/dashboardRules";
import { formatDate } from "../../lib/dateUtils";
import { InsightBoard, PageHeader, SignalCard } from "../../components";

export function ExportsPage({ data }: { data: AppDataSnapshot }) {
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


import type { AppDataSnapshot, Application, Interaction, Task } from "../../types";
import type { ModalState, SelectedState } from "../../app/appTypes";
import { getDueTone } from "../../lib/dashboardRules";
import { applicationById, companyById, contactById, roleTargetById } from "../../lib/entityLookup";
import { formatDate, todayIso } from "../../lib/dateUtils";
import { priorityTone, relationshipTone, statusTone } from "../../lib/formatUtils";
import { Badge, EmptyState } from "../../components";
import { InteractionTimeline } from "../interactions/InteractionTimeline";

export function DetailPanel({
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
        <InteractionTimeline interactions={relatedInteractions} onEdit={(item) => onEdit({ kind: "interaction", mode: "edit", record: item })} />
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


export function MiniSection({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="mini-section">
      <span className="eyebrow">{title}</span>
      {items.length === 0 ? <p>No linked records.</p> : items.map((item) => <p key={item}>{item}</p>)}
    </div>
  );
}


export function DetailGrid({ items }: { items: Array<{ label: string; value: string }> }) {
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


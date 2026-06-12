import { useMemo, useState } from "react";
import { getPostgradApi } from "../api";
import { navigation } from "./navigation";
import type { ModalState, SearchSelection, SelectedState } from "./appTypes";
import type { Application, EntityPayload, Interaction, PageKey, Task } from "../types";
import { dateOffset, todayIso } from "../lib/dateUtils";
import { applicationById, companyById, contactById, roleTargetById } from "../lib/entityLookup";
import { classNames } from "../lib/formatUtils";
import { EmptyState, ErrorState, LoadingPanel } from "../components";
import { useAppData } from "../hooks/useAppData";
import { useModalState } from "../hooks/useModalState";
import { MissionControlPage } from "../features/mission-control/MissionControlPage";
import { CompaniesPage } from "../features/companies/CompaniesPage";
import { RoleTargetsPage } from "../features/role-targets/RoleTargetsPage";
import { ApplicationsPage } from "../features/applications/ApplicationsPage";
import { ContactsPage } from "../features/contacts/ContactsPage";
import { FollowUpsPage } from "../features/tasks/FollowUpsPage";
import { ResumeInterviewPage } from "../features/resume/ResumeInterviewPage";
import { WeeklyPlanPage } from "../features/weekly/WeeklyPlanPage";
import { ExportsPage } from "../features/exports/ExportsPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { DetailPanel } from "../features/details/DetailPanel";
import { EntityModal } from "../features/modals/EntityModal";
import { requireRecord } from "./modalUtils";
import { selectedFromSearch } from "./search";

export default function App() {
  const [activePage, setActivePage] = useState<PageKey>("mission");
  const [globalQuery, setGlobalQuery] = useState("");
  const { summary, data, health, isLoading, isMutating, error, toast, loadData, mutate } = useAppData();
  const { modal, setModal, selected, setSelected } = useModalState();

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

  async function clearUserActivity() {
    await mutate("User activity cleared.", () => getPostgradApi().settings.clearUserActivity());
  }

  async function resetFreshStart() {
    await mutate("Reset to fresh start.", () => getPostgradApi().settings.resetFreshStart());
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
        <MissionControlPage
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
      return <CompaniesPage companies={data.companies} onCreate={() => setModal({ kind: "company", mode: "create" })} onEdit={(record) => setModal({ kind: "company", mode: "edit", record })} onSelect={(id) => setSelected({ kind: "company", id })} />;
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
    if (activePage === "resume") return <ResumeInterviewPage data={data} />;
    if (activePage === "weekly") return <WeeklyPlanPage data={data} />;
    if (activePage === "exports") return <ExportsPage data={data} />;
    return <SettingsPage settings={data.settings} onSave={saveSettings} onClearUserActivity={clearUserActivity} onResetFreshStart={resetFreshStart} />;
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

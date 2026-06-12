import { useMemo, useState } from "react";
import type { RoleTarget } from "../../types";
import { companyPriorities, roleTargetStatuses } from "../../app/formOptions";
import { includesQuery, priorityTone, statusTone } from "../../lib/formatUtils";
import { Badge, EmptyState, FilterBar, InsightBoard, MetricStrip, PageHeader } from "../../components";

export function RoleTargetsPage({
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


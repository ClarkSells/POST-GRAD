import { useMemo, useState } from "react";
import type { Application } from "../../types";
import { applicationStatuses } from "../../app/formOptions";
import { getDueTone, isDueOnOrBefore, isOpenPipelineStatus } from "../../lib/dashboardRules";
import { duePhrase, formatDate, todayIso } from "../../lib/dateUtils";
import { includesQuery, statusTone } from "../../lib/formatUtils";
import { Badge, EmptyState, FilterBar, InsightBoard, MetricStrip, PageHeader, ProgressMeter } from "../../components";

export function ApplicationsPage({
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


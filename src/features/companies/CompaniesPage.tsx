import { useMemo, useState } from "react";
import type { Company } from "../../types";
import { companyPriorities, companyStatuses } from "../../app/formOptions";
import { includesQuery, priorityTone, statusTone } from "../../lib/formatUtils";
import { Badge, EmptyState, FilterBar, InsightBoard, MetricStrip, PageHeader, ProgressMeter } from "../../components";

export function CompaniesPage({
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


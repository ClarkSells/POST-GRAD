import { useState } from "react";
import type { Contact } from "../../types";
import { relationshipTypes } from "../../app/formOptions";
import { getDueTone } from "../../lib/dashboardRules";
import { duePhrase, formatDate, todayIso } from "../../lib/dateUtils";
import { includesQuery, relationshipTone } from "../../lib/formatUtils";
import { Badge, EmptyState, FilterBar, InsightBoard, MetricStrip, PageHeader, ProgressMeter } from "../../components";

export function ContactsPage({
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


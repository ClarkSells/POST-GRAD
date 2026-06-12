import { type FormEvent } from "react";
import type { AppDataSnapshot, EntityPayload } from "../../types";
import type { ModalState } from "../../app/appTypes";
import { entityLabels } from "../../app/appTypes";
import { applicationStatuses, companyPriorities, companyStatuses, interactionTypes, relationshipTypes, roleTargetStatuses, taskPriorities, taskStatuses } from "../../app/formOptions";
import { todayIso } from "../../lib/dateUtils";

export function Field({ label, name, defaultValue = "", type = "text", required = false }: { label: string; name: string; defaultValue?: string | number | null; type?: string; required?: boolean }) {
  return (
    <label>
      <span>{label}</span>
      <input name={name} defaultValue={defaultValue ?? ""} type={type} required={required} />
    </label>
  );
}


export function SelectField({ label, name, value, options, required = false }: { label: string; name: string; value?: string | null; options: string[]; required?: boolean }) {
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


export function EntitySelectField({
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


export function EntityModal({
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
            <h2>{modal.mode === "create" ? `Add ${entityLabels[modal.kind]}` : `Edit ${entityLabels[modal.kind]}`}</h2>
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


export function renderFormFields(modal: ModalState, data: AppDataSnapshot) {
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
        <Field label="Source group" name="source_group" defaultValue={record?.source_group} />
        <Field label="Source note" name="source_note" defaultValue={record?.source_note} />
        <label className="span-2">
          <span>Notes</span>
          <textarea name="notes" defaultValue={record?.notes ?? ""} />
        </label>
      </>
    );
  }

  if (modal.kind === "roleTarget") {
    const record = modal.record;
    return (
      <>
        <Field label="Role title" name="title" defaultValue={record?.title} required />
        <Field label="Lane / category" name="lane" defaultValue={record?.lane ?? "Big National CRE Brokerages / Investment Sales"} required />
        <SelectField label="Priority" name="priority" value={record?.priority ?? "A"} options={companyPriorities} />
        <SelectField label="Status" name="status" value={record?.status ?? "Target"} options={roleTargetStatuses} />
        <EntitySelectField label="Linked company" name="target_company_id" value={record?.target_company_id ?? ""} options={data.companies.map((company) => ({ value: company.id, label: company.name }))} />
        <Field label="Source group" name="source_group" defaultValue={record?.source_group} />
        <Field label="Source note" name="source_note" defaultValue={record?.source_note} />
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


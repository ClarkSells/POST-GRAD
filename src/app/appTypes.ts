import type { Application, Company, Contact, EntityKind, Interaction, RoleTarget, Task } from "../types";

export type ModalState =
  | { kind: "company"; mode: "create" | "edit"; record?: Company }
  | { kind: "roleTarget"; mode: "create" | "edit"; record?: RoleTarget }
  | { kind: "contact"; mode: "create" | "edit"; record?: Contact }
  | { kind: "application"; mode: "create" | "edit"; record?: Application }
  | { kind: "task"; mode: "create" | "edit"; record?: Task }
  | { kind: "interaction"; mode: "create" | "edit"; record?: Interaction };

export type SelectedState = { kind: EntityKind; id: string } | null;
export type SearchSelection = NonNullable<SelectedState>;

export const entityLabels: Record<NonNullable<ModalState>["kind"], string> = {
  company: "Company",
  roleTarget: "Role Target",
  contact: "Contact",
  application: "Application",
  task: "Task",
  interaction: "Interaction"
};

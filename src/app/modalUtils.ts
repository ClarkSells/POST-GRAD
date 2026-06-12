import type { ModalState } from "./appTypes";

export function requireRecord(modal: ModalState) {
  if (!modal.record) {
    throw new Error("Edit record is missing.");
  }
  return modal.record;
}


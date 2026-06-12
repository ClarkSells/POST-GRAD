import { useState } from "react";
import type { ModalState, SelectedState } from "../app/appTypes";

export function useModalState() {
  const [modal, setModal] = useState<ModalState | null>(null);
  const [selected, setSelected] = useState<SelectedState>(null);

  return {
    modal,
    setModal,
    selected,
    setSelected
  };
}

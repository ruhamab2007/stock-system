"use client";

import { CModal, CModalHeader } from "@coreui/react";
import { useId, type ReactNode } from "react";

export function FormPopup({ title, size, visible = true, unmountOnClose = true, dismissible = true, onClose, children }: {
  title: string;
  size?: "lg" | "xl";
  visible?: boolean;
  unmountOnClose?: boolean;
  dismissible?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  return <CModal visible={visible} unmountOnClose={unmountOnClose} alignment="center" size={size} scrollable
    backdrop={dismissible ? true : "static"} keyboard={dismissible}
    onClose={onClose} aria-labelledby={titleId} className="catalog-modal">
    <CModalHeader closeButton={dismissible}><h2 className="modal-title h5" id={titleId}>{title}</h2></CModalHeader>
    {children}
  </CModal>;
}

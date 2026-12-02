"use client";

import { CModal, CModalBody, CModalFooter, CModalHeader } from "@coreui/react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Department, PartySummary, Subdepartment, Supplier, supplierFields } from "@/lib/material-catalog/stock-parties";
import { CatalogGrid } from "../catalog-grid";
import { loadStockParty } from "./actions";
import { PartyForm } from "./party-form";

type Editor =
  | { status: "create" }
  | { status: "loading" }
  | { status: "edit"; entry: Supplier | Subdepartment }
  | { status: "error"; message: string };

type PartyListProps = {
  rows: PartySummary[];
  initiallyCreating: boolean;
  legacyCloseHref?: string;
} & (
  | { kind: "supplier"; fields: typeof supplierFields; initialEntry?: Supplier }
  | { kind: "subdepartment"; departments: Department[]; initialEntry?: Subdepartment }
);

export function PartyList(props: PartyListProps) {
  const { rows, kind, initialEntry, initiallyCreating, legacyCloseHref } = props;
  const isCompany = kind === "supplier";
  const label = isCompany ? "บริษัท" : "หน่วยงานย่อย";
  const router = useRouter();
  const [editor, setEditor] = useState<Editor | null>(() => {
    if (initialEntry) return { status: "edit", entry: initialEntry };
    return initiallyCreating ? { status: "create" } : null;
  });

  const editParty = useCallback((id: number) => {
    const loading: Editor = { status: "loading" };
    setEditor(loading);
    void loadStockParty(kind, id)
      .then((entry) => {
        setEditor((current) => {
          if (current !== loading) return current;
          return entry ? { status: "edit", entry }
            : { status: "error", message: `ไม่พบ${label}ที่ต้องการแก้ไข` };
        });
      })
      .catch(() => {
        setEditor((current) => current === loading
          ? { status: "error", message: `โหลดข้อมูล${label}ไม่สำเร็จ กรุณาลองใหม่` }
          : current);
      });
  }, [kind, label]);

  const close = () => {
    setEditor(null);
    if (legacyCloseHref) router.replace(legacyCloseHref, { scroll: false });
  };

  const entry = editor?.status === "edit" ? editor.entry : undefined;
  return <>
    <section className="x-grid" aria-labelledby="party-list-heading">
      <div className="x-grid-head material-section-heading flex-wrap gap-2">
        <h2 id="party-list-heading" className="h6 mb-0">ข้อมูล{label}</h2>
        <button type="button" className="btn btn-sm btn-primary ms-auto"
          onClick={() => setEditor({ status: "create" })}>เพิ่ม{label}</button>
      </div>
      <CatalogGrid rows={rows} isCategory management={isCompany ? "companies" : "subdepartments"} onEdit={editParty} />
    </section>
    {editor && <CModal visible alignment="center" size={isCompany ? "lg" : undefined} scrollable onClose={close}
      className="catalog-modal" aria-labelledby="party-heading">
      <CModalHeader>
        <h2 id="party-heading" className="modal-title h5">
          {editor.status === "create" ? "บันทึกข้อมูล" : "แก้ไขข้อมูล"}{label}
        </h2>
      </CModalHeader>
      {editor.status === "create" || editor.status === "edit"
        ? props.kind === "supplier"
          ? <PartyForm kind="supplier" entry={entry && "address" in entry ? entry : undefined}
              fields={props.fields} onClose={close} />
          : <PartyForm kind="subdepartment" entry={entry && "departmentId" in entry ? entry : undefined}
              departments={props.departments} onClose={close} />
        : <>
          <CModalBody>
            {editor.status === "loading"
              ? <p className="mb-0" role="status">กำลังโหลดข้อมูล{label}…</p>
              : <p className="alert alert-danger mb-0" role="alert">{editor.message}</p>}
          </CModalBody>
          <CModalFooter>
            <button type="button" className="btn btn-outline-secondary" onClick={close}>ปิด</button>
          </CModalFooter>
        </>}
    </CModal>}
  </>;
}

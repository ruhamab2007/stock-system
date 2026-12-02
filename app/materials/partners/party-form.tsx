"use client";

import { SaveButtonLabel } from "@/app/save-button-label";
import { CModalBody, CModalFooter } from "@coreui/react";
import { startTransition, useActionState } from "react";
import type { Department, Subdepartment, Supplier, supplierFields } from "@/lib/material-catalog/stock-parties";
import { saveStockParty } from "./actions";
import type { CatalogResult } from "../actions";

type PartyFormProps = { onClose: () => void } & (
  | { kind: "supplier"; entry?: Supplier; fields: typeof supplierFields }
  | { kind: "subdepartment"; entry?: Subdepartment; departments: Department[] }
);

export function PartyForm(props: PartyFormProps) {
  const [result, dispatch, saving] = useActionState<CatalogResult | null, FormData>(saveStockParty, null);
  const { kind, entry } = props;
  const isCompany = kind === "supplier";
  const saved = result?.success === true;

  const form = <form id="party-editor-form" method="post" onSubmit={(event) => {
    event.preventDefault();
    if (saving || saved) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  }}>
    <fieldset disabled={saving || saved} className={isCompany ? "catalog-modal-fields" : "catalog-modal-fields d-flex flex-column"}>
      <input type="hidden" name="kind" value={kind} />
      {entry && <input type="hidden" name="id" value={entry.id} />}
      {result && <div className={isCompany ? "catalog-field-wide" : "p-2"}>
        <p className={`alert alert-${result.success ? "success" : "danger"} mb-0`} role={result.success ? "status" : "alert"}>{result.message}</p>
      </div>}
      <div className="material-field catalog-field-wide">
        <label className="form-label" htmlFor="party-name">{isCompany ? "ชื่อบริษัท" : "ชื่อหน่วยงานย่อย"} *</label>
        <input className="form-control" id="party-name" name="name" defaultValue={entry?.name}
          maxLength={kind === "supplier" ? 80 : 40} required />
      </div>
      {props.kind === "supplier" && props.fields.map(([key, label, max]) => (
        <div key={key} className={key === "address" ? "material-field catalog-field-wide" : "material-field material-field-short"}>
          <label className="form-label" htmlFor={`party-${key}`}>{key === "bankName" ? "ชื่อธนาคาร" : label}</label>
          <input className="form-control" id={`party-${key}`} name={key} maxLength={max}
            list={key === "bankName" ? "company-banks" : undefined}
            defaultValue={props.entry?.[key] ?? ""} pattern={key === "postalCode" ? "[0-9]{5}" : undefined} />
          {key === "bankName" && <datalist id="company-banks">
            {["กรุงเทพ", "กรุงไทย", "กรุงศรี", "กสิกรไทย", "ไทยพาณิชย์", "ออมสิน", "ทีเอ็มบี", "ธ.ก.ส.", "ธอส."].map((bank) =>
              <option key={bank} value={bank} />)}
          </datalist>}
        </div>
      ))}
      {props.kind === "subdepartment" && <div className="material-field material-field-short">
        <label className="form-label" htmlFor="party-department">หน่วยงานหลัก *</label>
        <div>
          <select className="form-select" id="party-department" name="departmentId"
            defaultValue={props.entry?.departmentId ?? ""} disabled={Boolean(props.entry?.referenced)}
            aria-describedby={props.entry?.referenced ? "department-note" : undefined} required>
            <option value="">เลือกหน่วยงานหลัก</option>
            {props.departments.map(({ id, name }) => <option key={id} value={id}>{name || id}</option>)}
            {props.entry && !props.departments.some(({ id }) => id === props.entry?.departmentId) &&
              <option value={props.entry.departmentId}>{props.entry.departmentId}</option>}
          </select>
          {props.entry?.referenced ? <>
            <input type="hidden" name="departmentId" value={props.entry.departmentId} />
            <p className="form-text mb-0" id="department-note">หน่วยงานย่อยนี้มีใบขอเบิกอ้างถึง จึงเปลี่ยนสังกัดไม่ได้</p>
          </> : null}
        </div>
      </div>}
      {isCompany || entry ? <div className="material-field material-field-short">
        <label className="form-label" htmlFor="party-status">สถานะ *</label>
        <select className="form-select" id="party-status" name="status" defaultValue={entry && !entry.active ? "N" : "Y"}>
          <option value="Y">ใช้งาน</option><option value="N">ปิดใช้งาน</option>
        </select>
      </div> : <input type="hidden" name="status" value="Y" />}
    </fieldset>
  </form>;

  return <>
    <CModalBody>{form}</CModalBody>
    <CModalFooter>
      <button type="button" onClick={props.onClose} className="btn btn-outline-secondary" disabled={saving}>
        {saved ? "ปิด" : "ยกเลิก"}
      </button>
      {!saved && <button type="submit" form="party-editor-form" className="btn btn-primary" disabled={saving}>
        <SaveButtonLabel pending={saving} label="บันทึกข้อมูล" />
      </button>}
    </CModalFooter>
  </>;
}

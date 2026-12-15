"use client";

import { SaveButtonLabel } from "@/app/save-button-label";
import { useRouter } from "next/navigation";
import { CModal, CModalBody, CModalFooter, CModalHeader } from "@coreui/react";
import { startTransition, useActionState, useRef } from "react";
import type { Category, Material } from "@/lib/material-catalog/catalog";
import { saveCatalogEntry, type CatalogResult } from "./actions";

type CatalogFormProps =
  | { kind: "category"; entry?: Category; cancelHref: string }
  | { kind: "material"; entry?: Material; categories: Category[]; cancelHref: string };

export function CatalogForm(props: CatalogFormProps) {
  const { kind, entry } = props;
  const router = useRouter();
  const isMaterial = kind === "material";
  const [result, dispatch, saving] = useActionState<CatalogResult | null, FormData>(saveCatalogEntry, null);
  const createRequest = useRef<string | undefined>(undefined);
  const saved = result?.success === true;
  const entity = isMaterial ? "วัสดุ" : "ประเภทวัสดุ";
  const closeEditor = () => router.replace(props.cancelHref, { scroll: false });
  const basicFields = <>
      <div className="material-field material-field-short">
        <label className="form-label" htmlFor="catalog-id">รหัส{entity}</label>
        <input className="form-control catalog-readonly" id="catalog-id" name={entry ? "id" : undefined}
          value={entry?.id ?? result?.entryId ?? "ระบบออกเลขเมื่อบันทึก"} readOnly />
      </div>
      <div className="material-field catalog-field-wide">
        <label className="form-label" htmlFor="catalog-name">{isMaterial ? "ชื่อวัสดุ" : "ชื่อประเภทวัสดุ"} *</label>
        <input className="form-control" id="catalog-name" name="name" maxLength={80} defaultValue={entry?.name} required />
      </div>
  </>;

  const form = <form id="catalog-editor-form" method="post" onSubmit={(event) => {
    event.preventDefault();
    if (saving || saved) return;
    const data = new FormData(event.currentTarget);
    if (!entry) {
      createRequest.current ??= Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
        byte.toString(16).padStart(2, "0")).join("");
      data.set("requestId", createRequest.current);
    }
    startTransition(() => dispatch(data));
  }}>
    <fieldset disabled={saving || saved}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="mode" value={entry ? "edit" : "create"} />
      {result && <div className="p-2"><p className={`alert alert-${result.success ? "success" : "danger"} mb-0`} role={result.success ? "status" : "alert"}>{result.message}</p></div>}
      {props.kind === "material" ? <div className="catalog-modal-fields">
        <div className="material-field material-field-short">
          <label className="form-label" htmlFor="catalog-type">ประเภท *</label>
          <select className="form-select" id="catalog-type" name="typeId" defaultValue={props.entry?.typeId ?? ""} required>
            <option value="">เลือกประเภท</option>
            {props.categories.filter((category) => category.active || category.id === props.entry?.typeId).map((category) => (
              <option key={category.id} value={category.id}>{category.name}{category.active ? "" : " (ปิดใช้งาน)"}</option>
            ))}
            {props.entry && !props.categories.some((category) => category.id === props.entry?.typeId) &&
              <option value={props.entry.typeId}>ประเภทเดิม #{props.entry.typeId}</option>}
          </select>
        </div>
        {basicFields}
        <div className="material-field material-field-short">
          <label className="form-label" htmlFor="catalog-unit">หน่วยนับ *</label>
          <input className="form-control" id="catalog-unit" name="unit" maxLength={20} defaultValue={props.entry?.unit ?? ""} required />
        </div>
        <div className="material-field material-field-short">
          <label className="form-label" htmlFor="catalog-stock">{entry ? "จำนวนที่มีในคลัง" : "จำนวนเริ่มต้น *"}</label>
          {props.entry
            ? <input className="form-control catalog-readonly" id="catalog-stock" value={props.entry.stock ?? 0}
                aria-describedby="catalog-stock-help" readOnly />
            : <input className="form-control" type="number" id="catalog-stock" name="openingQuantity"
                min="0" step="any" aria-describedby="catalog-stock-help" required />}
          <div className="form-text mt-0" id="catalog-stock-help">
            {entry ? "เพิ่มยอดได้จากเมนูรับเข้าคลัง" : "กรอก 0 หากยังไม่มีวัสดุในคลัง ยอดนี้จะไม่สร้างรายการรับเข้า"}
          </div>
        </div>
        <div className="material-field material-field-short">
          <label className="form-label" htmlFor="catalog-threshold">เกณฑ์แจ้งเตือน *</label>
          <input className="form-control" type="number" id="catalog-threshold" name="threshold" min="0" step="any"
            defaultValue={props.entry?.threshold ?? 0} required />
        </div>
        <div className="material-field material-field-short">
          <label className="form-label" htmlFor="catalog-mis">รหัส MIS</label>
          <input className="form-control" id="catalog-mis" name="misId" maxLength={7} defaultValue={props.entry?.misId} />
        </div>
        <MaterialChoice label="ภาควิชาเบิกได้หรือไม่" name="departmental" yes="เบิกได้" no="เบิกไม่ได้"
          checked={Boolean(props.entry?.departmental)} />
        <MaterialChoice label="สถานะการใช้งาน" name="status" yes="ใช้งาน" no="ไม่ใช้งาน"
          checked={props.entry ? Boolean(props.entry.active) : true} />
      </div> : <div className="catalog-modal-fields d-flex flex-column">
        {basicFields}
        <MaterialChoice label="สถานะการใช้งาน" name="status" yes="ใช้งาน" no="ไม่ใช้งาน"
          checked={entry ? Boolean(entry.active) : true} />
      </div>}
    </fieldset>
  </form>;

  return <CModal visible alignment="center" size={isMaterial ? "lg" : undefined} scrollable onClose={closeEditor}
    className="catalog-modal" aria-labelledby="catalog-heading">
    <CModalHeader>
      <h2 id="catalog-heading" className="modal-title h5">
        {entry ? "แก้ไขข้อมูล" : "บันทึกข้อมูล"}{entity}
      </h2>
    </CModalHeader>
    <CModalBody>{form}</CModalBody>
    <CModalFooter>
      <button type="button" onClick={closeEditor} disabled={saving} className="btn btn-outline-secondary">
        {saved ? "ปิด" : "ยกเลิก"}
      </button>
      {!saved && <button type="submit" form="catalog-editor-form" disabled={saving} className="btn btn-primary">
        <SaveButtonLabel pending={saving} label="บันทึกข้อมูล" />
      </button>}
    </CModalFooter>
  </CModal>;
}

function MaterialChoice({ label, name, yes, no, checked }: {
  label: string;
  name: string;
  yes: string;
  no: string;
  checked: boolean;
}) {
  return <div className="material-field" role="group" aria-labelledby={`catalog-${name}-label`}>
    <span id={`catalog-${name}-label`}>{label}</span>
    <div className="d-flex flex-wrap gap-3">
      <label className="form-check mb-0">
        <input className="form-check-input" type="radio" name={name} value="Y" defaultChecked={checked} /> {yes}
      </label>
      <label className="form-check mb-0">
        <input className="form-check-input" type="radio" name={name} value="N" defaultChecked={!checked} /> {no}
      </label>
    </div>
  </div>;
}

"use client";

import { SaveButtonLabel } from "@/app/save-button-label";
import { CModalBody, CModalFooter } from "@coreui/react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useRef, useState } from "react";
import type { readRequestOptions, RequestDraft } from "@/lib/requisitions/read-requests";
import { submitRequisition, type RequestState } from "./actions";
import { RequestLinesGrid } from "./request-lines-grid";
import { FormPopup } from "../material-issuance/form-popup";

type Options = Awaited<ReturnType<typeof readRequestOptions>>;
type Props = { draft?: RequestDraft; options: Options; requesterId: string; date: string; year: string; unavailable: boolean; closeHref: string };
type FormRow = { id: number; line?: RequestDraft["lines"][number]; material: string; quantity: string };
const emptyRow = (id: number): FormRow => ({ id, material: "", quantity: "" });

export function RequestForm({ draft, options, requesterId, date, year, unavailable, closeHref }: Props) {
  const router = useRouter();
  const [state, dispatch, saving] = useActionState<RequestState | null, FormData>(submitRequisition, null);
  const [pendingRemoval, setPendingRemoval] = useState<number | null>(null);
  const [materialQuery, setMaterialQuery] = useState("");
  const [selectedMaterial, setSelectedMaterial] = useState("");
  const [rows, setRows] = useState<FormRow[]>(() => draft?.lines.length
    ? draft.lines.map((line, index) => ({ id: index + 1, line, material: String(line.materialId), quantity: String(line.quantity) }))
    : unavailable ? [] : [emptyRow(1)]);
  const next = useRef(rows.length + 1);
  const addRow = () => {
    const id = next.current++;
    setRows((items) => [...items, emptyRow(id)]);
  };
  const materialTerm = materialQuery.trim().toLocaleLowerCase("th-TH");
  const matchingMaterials = materialTerm ? options.materials.filter(({ id, name }) =>
    (String(id).includes(materialTerm) || name.toLocaleLowerCase("th-TH").includes(materialTerm)) &&
    !rows.some((row) => row.material === String(id)),
  ) : [];
  const canAddMaterial = matchingMaterials.some(({ id }) => String(id) === selectedMaterial) &&
    (rows.length < 50 || rows.some((row) => !row.material));

  function addSelectedMaterial() {
    if (!canAddMaterial) return;
    const empty = rows.find((row) => !row.material);
    const id = empty?.id ?? next.current++;
    setRows((items) => empty
      ? items.map((item) => item.id === id ? { ...item, material: selectedMaterial } : item)
      : [...items, { ...emptyRow(id), material: selectedMaterial }]);
    setSelectedMaterial("");
  }
  const rowToRemove = rows.find((item) => item.id === pendingRemoval);
  const removalName = rowToRemove && (
    options.materials.find(({ id }) => String(id) === rowToRemove.material)?.name ??
    (rowToRemove.line && String(rowToRemove.line.materialId) === rowToRemove.material ? rowToRemove.line.name : undefined)
  );
  const changeRow = (id: number, field: "material" | "quantity", value: string) =>
    setRows((items) => items.map((item) => item.id === id ? { ...item, [field]: value } : item));

  function saveWithRows(data: FormData) {
    if (saving || unavailable || rows.length === 0 || rowToRemove) return;
    for (const { material, quantity } of rows) {
      data.append("materialId", material);
      data.append("quantity", quantity);
    }
    startTransition(() => dispatch(data));
  }

  const close = () => {
    router.replace(closeHref, { scroll: false });
    if (state?.id) router.refresh();
  };
  const title = draft ? "แก้ไขใบขอเบิกวัสดุ" : "สร้างใบขอเบิกวัสดุ";
  if (state?.id) return <FormPopup title={title} size="xl" onClose={close}>
    <CModalBody><p className="alert alert-success mb-0" role="status">{state.message} · เลขที่ใบ {state.number}</p></CModalBody>
    <CModalFooter><button type="button" className="btn btn-primary" onClick={close}>ปิด</button></CModalFooter>
  </FormPopup>;

  return (
    <FormPopup title={title} size="xl" onClose={close} dismissible={!saving}>
      <CModalBody>
        <form id="request-details-form" method="post" onSubmit={(event) => {
          event.preventDefault();
          saveWithRows(new FormData(event.currentTarget));
        }}>
          <fieldset className="catalog-modal-fields d-flex flex-column" disabled={saving}>
            {draft && <>
              <input type="hidden" name="id" value={draft.id} />
              <input type="hidden" name="revision" value={draft.revision} />
            </>}
            {state && <p className="alert alert-warning mb-0" role="alert">{state.message}</p>}
            <div className="material-field material-field-short">
              <label className="form-label" htmlFor="request-date">วันที่ขอเบิก *</label>
              <input className="form-control" id="request-date" name="date" type="date" defaultValue={draft?.date?.slice(0, 10) || date} required />
            </div>
            <div className="material-field">
              <span className="form-label">เลขที่ขอเบิก</span>
              <span>{draft ? `${draft.number}/${draft.year}` : "กำหนดเมื่อบันทึก"} <small className="text-body-secondary">· ปีงบประมาณ {year}</small></span>
            </div>
            <div className="material-field material-field-short">
              <label className="form-label" htmlFor="request-person">ผู้ขอเบิก *</label>
              <select className="form-select" id="request-person" name="requester" defaultValue={draft?.requester ?? requesterId}
                disabled={!options.people.length} required>
                <option value="">เลือกผู้ขอเบิก</option>
                {options.people.map(({ id, name }) => <option key={id} value={id}>{name || id}</option>)}
              </select>
            </div>
            <div className="material-field material-field-short">
              <label className="form-label" htmlFor="request-department">หน่วยงานย่อย *</label>
              <div>
                <select className="form-select" id="request-department" name="subdepartment" defaultValue={draft?.subdepartment ?? ""}
                  disabled={!draft && !options.subdepartments.length} required>
                  <option value="">เลือกหน่วยงานย่อย</option>
                  {options.subdepartments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                  {draft && !options.subdepartments.some(({ id }) => id === draft.subdepartment) &&
                    <option value={draft.subdepartment}>หน่วยงานเดิม #{draft.subdepartment}</option>}
                </select>
                {unavailable && <p className="form-text mb-0" role="status">
                  ไม่มีผู้ขอเบิกหรือหน่วยงานย่อยที่เปิดใช้งานสำหรับบันทึกใบขอเบิก
                </p>}
              </div>
            </div>
            <div className="material-field">
              <label className="form-label" htmlFor="request-subject">เรื่อง *</label>
              <textarea className="form-control" id="request-subject" name="subject" rows={2}
                defaultValue={draft?.subject} maxLength={150} required />
            </div>
            <div className="material-field">
              <label className="form-label" htmlFor="request-remarks">หมายเหตุ</label>
              <textarea className="form-control" id="request-remarks" name="remarks" defaultValue={draft?.remarks} maxLength={200} />
            </div>
          </fieldset>
        </form>
        {rowToRemove && <div className="alert alert-warning d-flex flex-wrap align-items-center gap-2 mt-3" role="group" aria-label="ยืนยันการลบรายการ">
          {removalName ? <>ต้องการลบ “{removalName}” ออกจากใบขอเบิกหรือไม่?</> :
            "ต้องการลบแถวนี้ออกจากใบขอเบิกหรือไม่?"}
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setPendingRemoval(null)}>ยกเลิกการลบ</button>
          <button type="button" className="btn btn-sm btn-outline-danger" disabled={saving || unavailable}
            onClick={() => {
              setRows((items) => items.filter(({ id }) => id !== pendingRemoval));
              setPendingRemoval(null);
            }}>ยืนยันการลบ</button>
        </div>}
        <section className="x-grid request-lines mt-3" aria-labelledby="request-lines-heading">
          <div className="x-grid-head">
            <h2 className="h6 mb-0" id="request-lines-heading">รายการที่ขอเบิก</h2>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-sm btn-outline-primary" disabled={saving || unavailable || rows.length >= 50}
                onClick={addRow}>เพิ่มรายการวัสดุ</button>
            </div>
          </div>
          <fieldset className="d-flex flex-wrap gap-2 align-items-center px-3 py-2" disabled={saving || unavailable}>
            <label htmlFor="line-material-search" className="visually-hidden">ค้นหาวัสดุด้วยชื่อหรือรหัส</label>
            <input id="line-material-search" type="search" className="form-control form-control-sm w-auto"
              placeholder="ค้นหาชื่อหรือรหัสวัสดุ" value={materialQuery}
              onChange={(event) => { setMaterialQuery(event.target.value); setSelectedMaterial(""); }} />
            {materialTerm && <div className="d-flex flex-wrap gap-2 align-items-center">
              <label htmlFor="line-material-match" className="visually-hidden">ผลค้นหาวัสดุ</label>
              <select id="line-material-match" className="form-select form-select-sm w-auto" value={selectedMaterial}
                onChange={(event) => setSelectedMaterial(event.target.value)}>
                <option value="">{matchingMaterials.length ? "เลือกวัสดุจากผลค้นหา" : "ไม่พบวัสดุที่เพิ่มได้"}</option>
                {matchingMaterials.map(({ id, name, stock, unit }) =>
                  <option key={id} value={id}>{name} · คงเหลือ {stock} {unit}</option>)}
              </select>
              <button type="button" onClick={addSelectedMaterial} disabled={!canAddMaterial}
                className="btn btn-sm btn-outline-primary">เพิ่มลงใบ</button>
            </div>}
          </fieldset>
          {rows.length === 0 && !unavailable ? <p className="mb-0 px-3 py-2 text-body-secondary" role="status">
            เพิ่มวัสดุอย่างน้อย 1 รายการก่อนบันทึกใบขอเบิก
          </p> : <RequestLinesGrid rows={rows.map(({ id, line, material, quantity }, index) => {
            const selected = options.materials.find((item) => String(item.id) === material);
            return {
              id, order: index + 1, material, quantity, unit: selected?.unit ?? "—",
              unavailableName: !selected && line && String(line.materialId) === material ? line.name ?? `วัสดุ #${material}` : undefined,
              disabled: unavailable || saving,
            };
          })} controls={{ materials: options.materials, change: changeRow, remove: setPendingRemoval }} />}
        </section>
      </CModalBody>
      <CModalFooter>
        <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={close}>ปิด</button>
        <button type="submit" form="request-details-form" className="btn btn-primary"
          disabled={saving || unavailable || rows.length === 0 || Boolean(rowToRemove)}>
          <SaveButtonLabel pending={saving} label={draft ? "บันทึกการเปลี่ยนแปลง" : "บันทึกใบขอเบิก"} />
        </button>
      </CModalFooter>
    </FormPopup>
  );
}

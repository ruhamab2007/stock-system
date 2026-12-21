"use client";

import { CModalBody, CModalFooter } from "@coreui/react";
import { SaveButtonLabel } from "@/app/save-button-label";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { readRequestOptions, RequestDraft } from "@/lib/requisitions/read-requests";
import { FormPopup } from "../material-issuance/form-popup";
import { PageSpinner } from "../page-spinner";
import { submitRequisition, type RequestState } from "./actions";
import { RequestLinesGrid } from "./request-lines-grid";

type Material = Awaited<ReturnType<typeof readRequestOptions>>["materials"][number];
type Props = {
  title: string; draft?: RequestDraft; options: { materials: Material[] }; closeHref: string;
  dateLabel: string; numberLabel: string; };
type FormRow = { id: number; materialId: number; name: string; unit: string; quantity: string };

const maxLines = 50;
const maxResults = 100;
const thaiCollator = "th-TH";
const validQuantity = (value: string) => value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) > 0;

/** Page title row: title on the left, save/cancel actions on the right (the save button submits the form by id). */
function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
    <h1 className="warehouse-page-title mb-0">{title}</h1>
    {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
  </div>;
}

function CardSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section className="card mb-0" aria-labelledby={id}>
    <div className="x-grid-head"><h2 className="h6 mb-0" id={id}>{title}</h2></div>
    <div className="card-body">{children}</div>
  </section>;
}

/** Modal that searches the available materials and returns one material with its quantity. */
function AddMaterialModal({ materials, taken, onAdd, onClose }: {
  materials: Material[]; taken: Set<number>; onAdd: (material: Material, quantity: string) => void; onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [quantity, setQuantity] = useState("");
  const term = query.trim().toLocaleLowerCase(thaiCollator);
  const available = materials.filter(({ id }) => !taken.has(id));
  const matches = (term ? available.filter(({ id, name }) =>
    String(id).includes(term) || name.toLocaleLowerCase(thaiCollator).includes(term)) : available).slice(0, maxResults);
  const material = matches.find(({ id }) => String(id) === selected);
  const overStock = Boolean(material) && validQuantity(quantity) && Number(quantity) > material!.stock;
  const canAdd = Boolean(material) && validQuantity(quantity) && !overStock;

  return <FormPopup title="เพิ่มรายการวัสดุ" onClose={onClose}>
    <form onSubmit={(event) => { event.preventDefault(); if (canAdd) onAdd(material!, quantity); }}>
      <CModalBody className="d-grid gap-3">
        <div>
          <label className="form-label" htmlFor="add-material-search">ค้นหาวัสดุ</label>
          <input id="add-material-search" type="search" className="form-control" autoFocus autoComplete="off"
            placeholder="ชื่อหรือรหัสวัสดุ" value={query}
            onChange={(event) => { setQuery(event.target.value); setSelected(""); }} />
        </div>
        <div>
          <label className="form-label" htmlFor="add-material-list">เลือกวัสดุ</label>
          <select id="add-material-list" className="form-select" size={6} value={selected}
            onChange={(event) => setSelected(event.target.value)}>
            {matches.length === 0 && <option disabled value="">ไม่พบวัสดุที่เพิ่มได้</option>}
            {matches.map(({ id, name, stock, unit }) =>
              <option key={id} value={id}>{name} · คงเหลือ {stock} {unit ?? ""}</option>)}
          </select>
          {available.length > matches.length && !term && <p className="form-text mb-0">แสดง {maxResults} รายการแรก พิมพ์ค้นหาเพื่อกรอง</p>}
        </div>
        <div>
          <label className="form-label" htmlFor="add-material-quantity">จำนวน{material?.unit ? ` (${material.unit})` : ""}</label>
          <input id="add-material-quantity" type="number" min="0" step="any" className="form-control" value={quantity}
            aria-invalid={overStock || undefined} onChange={(event) => setQuantity(event.target.value)} />
          {overStock && <p className="form-text text-danger mb-0" role="alert">จำนวนเกินยอดคงเหลือ ({material!.stock})</p>}
        </div>
      </CModalBody>
      <CModalFooter>
        <button type="button" className="btn btn-outline-secondary" onClick={onClose}>ยกเลิก</button>
        <button type="submit" className="btn btn-outline-primary" disabled={!canAdd}>เพิ่มลงใบ</button>
      </CModalFooter>
    </form>
  </FormPopup>;
}

export function RequestForm({ title, draft, options, closeHref, dateLabel, numberLabel }: Props) {
  const router = useRouter();
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, dispatch, saving] = useActionState<RequestState | null, FormData>(submitRequisition, null);
  const [problem, setProblem] = useState("");
  const [pendingRemoval, setPendingRemoval] = useState<number | null>(null);
  const [lineFilter, setLineFilter] = useState("");
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<{ subject: string } | null>(null);
  const [rows, setRows] = useState<FormRow[]>(() => (draft?.lines ?? []).map((line, index) => {
    const known = options.materials.find(({ id }) => id === line.materialId);
    return {
      id: index + 1, materialId: line.materialId, name: line.name ?? `วัสดุ #${line.materialId}`,
      unit: known?.unit ?? "—", quantity: String(line.quantity),
    };
  }));
  const next = useRef(rows.length + 1);
  const taken = useMemo(() => new Set(rows.map(({ materialId }) => materialId)), [rows]);
  const rowToRemove = rows.find((item) => item.id === pendingRemoval);
  const filterTerm = lineFilter.trim().toLocaleLowerCase(thaiCollator);
  const gridRows = rows.map((row, index) => ({
    id: row.id, order: index + 1, name: row.name, quantity: row.quantity, unit: row.unit, disabled: saving,
  })).filter(({ name }) => !filterTerm || name.toLocaleLowerCase(thaiCollator).includes(filterTerm));

  function addMaterial(material: Material, quantity: string) {
    if (rows.length >= maxLines || taken.has(material.id)) return;
    setRows((items) => [...items, {
      id: next.current++, materialId: material.id, name: material.name, unit: material.unit ?? "—", quantity,
    }]);
    setProblem("");
    setAdding(false);
  }

  // Step 1: validate the form and show the confirmation modal; nothing is sent yet.
  function review() {
    const form = formRef.current;
    if (!form || saving) return;
    if (!form.reportValidity()) return;
    if (rows.length === 0) return setProblem("กรุณาเพิ่มวัสดุอย่างน้อย 1 รายการก่อนบันทึกใบขอเบิก");
    if (rows.some(({ quantity }) => !validQuantity(quantity))) return setProblem("กรุณาระบุจำนวนที่มากกว่า 0 ให้ครบทุกรายการ");
    setProblem("");
    setConfirming({ subject: String(new FormData(form).get("subject") ?? "").trim() });
  }

  // Step 2: only after "ยืนยันส่ง" is the form data (subject, remarks, lines) sent to the server action.
  function submit() {
    const form = formRef.current;
    if (!form || saving) return;
    const data = new FormData(form);
    for (const { materialId, quantity } of rows) {
      data.append("materialId", String(materialId));
      data.append("quantity", quantity);
    }
    setConfirming(null);
    startTransition(() => dispatch(data));
  }

  const savedId = state?.id;
  useEffect(() => {
    if (!savedId) return;
    router.replace(closeHref);
    router.refresh();
  }, [savedId, closeHref, router]);
  if (savedId) return <>
    <PageHeader title={title} />
    <div className="card"><div className="card-body">
      <p className="alert alert-success" role="status">{state?.message} · เลขที่ใบ {state?.number}</p>
      <PageSpinner label="กำลังกลับไปรายการใบขอเบิก" />
    </div></div>
  </>;

  return (
    <>
    <PageHeader title={title} actions={<>
      <button type="submit" form={formId} className="btn btn-primary" disabled={saving || Boolean(rowToRemove)}>
        <SaveButtonLabel pending={saving} label={draft ? "บันทึกการเปลี่ยนแปลง" : "บันทึกใบขอเบิก"} />
      </button>
      <Link href={closeHref} className={`btn btn-outline-secondary${saving ? " disabled" : ""}`}
        aria-disabled={saving || undefined} tabIndex={saving ? -1 : undefined}>ยกเลิก</Link>
    </>} />
    <form id={formId} ref={formRef} method="post" className="d-grid gap-4" onSubmit={(event) => { event.preventDefault(); review(); }}>
      <fieldset className="d-grid gap-4 m-0 p-0 border-0 min-w-0" disabled={saving}>
        {draft && <>
          <input type="hidden" name="id" value={draft.id} />
          <input type="hidden" name="revision" value={draft.revision} />
        </>}
        {(state || problem) && <p className="alert alert-warning mb-0" role="alert">{problem || state?.message}</p>}

        <CardSection id="request-info-title" title="ข้อมูลใบขอเบิก">
          <div className="d-grid gap-3">
            <div className="d-flex flex-wrap column-gap-5 row-gap-2">
              <div><span className="text-body-secondary">วันที่ขอเบิก: </span><span className="fw-semibold">{dateLabel}</span></div>
              <div><span className="text-body-secondary">เลขที่ขอเบิก: </span><span className="fw-semibold">{numberLabel}</span></div>
            </div>
            <div>
              <label className="form-label" htmlFor="request-subject">เรื่อง</label>
              <textarea className="form-control" id="request-subject" name="subject" rows={2}
                defaultValue={draft?.subject} maxLength={150} required placeholder="ระบุเรื่องที่ขอเบิก (ไม่เกิน 150 ตัวอักษร)" />
            </div>
            <div>
              <label className="form-label" htmlFor="request-remarks">หมายเหตุ</label>
              <textarea className="form-control" id="request-remarks" name="remarks" rows={2}
                defaultValue={draft?.remarks} maxLength={200} placeholder="หมายเหตุเพิ่มเติม (ไม่เกิน 200 ตัวอักษร)" />
            </div>
          </div>
        </CardSection>

        <section className="x-grid request-lines mb-0" aria-labelledby="request-lines-heading">
          <div className="x-grid-head">
            <h2 className="h6 mb-0" id="request-lines-heading">รายการที่ขอเบิก</h2>
            <div className="x-toolbar d-flex flex-wrap align-items-center gap-2">
              <label htmlFor="line-search" className="visually-hidden">ค้นหารายการที่ขอเบิก</label>
              <input id="line-search" type="search" className="form-control form-control-sm w-auto"
                placeholder="ค้นหารายการ" value={lineFilter} onChange={(event) => setLineFilter(event.target.value)} />
              <button type="button" className="btn btn-sm btn-outline-primary" disabled={saving || rows.length >= maxLines}
                onClick={() => setAdding(true)}>เพิ่มรายการวัสดุ</button>
            </div>
          </div>
          {rowToRemove && <div className="alert alert-warning d-flex flex-wrap align-items-center gap-2 m-3" role="group" aria-label="ยืนยันการลบรายการ">
            ต้องการลบ “{rowToRemove.name}” ออกจากใบขอเบิกหรือไม่?
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setPendingRemoval(null)}>ยกเลิกการลบ</button>
            <button type="button" className="btn btn-sm btn-outline-danger" disabled={saving}
              onClick={() => {
                setRows((items) => items.filter(({ id }) => id !== pendingRemoval));
                setPendingRemoval(null);
              }}>ยืนยันการลบ</button>
          </div>}
          {rows.length === 0 ? <p className="mb-0 px-3 py-2 text-body-secondary" role="status">
            กด “เพิ่มรายการวัสดุ” เพื่อเลือกวัสดุอย่างน้อย 1 รายการก่อนบันทึกใบขอเบิก
          </p> : <RequestLinesGrid rows={gridRows} controls={{
            change: (id, quantity) => setRows((items) => items.map((item) => item.id === id ? { ...item, quantity } : item)),
            remove: setPendingRemoval,
          }} />}
        </section>

      </fieldset>
    </form>

      {adding && <AddMaterialModal materials={options.materials} taken={taken} onAdd={addMaterial} onClose={() => setAdding(false)} />}
      {confirming && <FormPopup title="ยืนยันการส่งใบขอเบิก" onClose={() => setConfirming(null)}>
        <CModalBody>
          <dl className="row mb-0">
            <dt className="col-sm-4">วันที่ขอเบิก</dt><dd className="col-sm-8">{dateLabel}</dd>
            <dt className="col-sm-4">เรื่อง</dt><dd className="col-sm-8 text-break">{confirming.subject}</dd>
            <dt className="col-sm-4">จำนวนรายการ</dt><dd className="col-sm-8 mb-0">{rows.length.toLocaleString("th-TH")} รายการ</dd>
          </dl>
        </CModalBody>
        <CModalFooter>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setConfirming(null)}>ยกเลิก</button>
          <button type="button" className="btn btn-primary" onClick={submit}>ยืนยันส่ง</button>
        </CModalFooter>
      </FormPopup>}
    </>
  );
}

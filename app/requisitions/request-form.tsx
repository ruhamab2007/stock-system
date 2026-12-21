"use client";

import { CModalBody, CModalFooter } from "@coreui/react";
import { SaveButtonLabel } from "@/app/save-button-label";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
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

function Icon({ name, size = 16, className }: { name: string; size?: number; className?: string }) {
  return <svg width={size} height={size} fill="currentColor" className={className} aria-hidden="true" focusable="false">
    <use href={`/red-wyvern-ui-kit/icons/free.svg#cil-${name}`} />
  </svg>;
}

/** Modal that searches the available materials (one autocomplete combobox) and returns one material with its quantity. */
function AddMaterialModal({ materials, taken, onAdd, onClose }: {
  materials: Material[]; taken: Set<number>; onAdd: (material: Material, quantity: string) => void; onClose: () => void;
}) {
  const baseId = useId();
  const listId = `${baseId}-list`;
  const optionId = (id: number) => `${baseId}-option-${id}`;
  const quantityRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Material | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [quantity, setQuantity] = useState("");
  // Once a material is picked the input shows its name, so the list is unfiltered again.
  const term = selected ? "" : query.trim().toLocaleLowerCase(thaiCollator);
  const available = materials.filter(({ id }) => !taken.has(id));
  const matches = (term ? available.filter(({ id, name }) =>
    String(id).includes(term) || name.toLocaleLowerCase(thaiCollator).includes(term)) : available).slice(0, maxResults);
  const active = matches[Math.min(activeIndex, matches.length - 1)];
  const overStock = Boolean(selected) && validQuantity(quantity) && Number(quantity) > selected!.stock;
  const canAdd = Boolean(selected) && validQuantity(quantity) && !overStock;

  useEffect(() => {
    if (open && active) document.getElementById(optionId(active.id))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active?.id]);

  function choose(material: Material) {
    setSelected(material);
    setQuery(material.name);
    setOpen(false);
    quantityRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) { setOpen(true); return; }
      if (matches.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((Math.min(activeIndex, matches.length - 1) + step + matches.length) % matches.length);
    } else if (event.key === "Enter" && open && active) {
      event.preventDefault();
      choose(active);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation(); // close the list only, keep the modal open
      setOpen(false);
    }
  }

  return <FormPopup title="เพิ่มรายการวัสดุ" onClose={onClose}>
    <form onSubmit={(event) => { event.preventDefault(); if (canAdd) onAdd(selected!, quantity); }}>
      <CModalBody className="d-grid gap-3 align-content-start material-combo-body">
        <div className="material-combo" onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}>
          <label className="form-label" htmlFor={`${baseId}-input`}>วัสดุ</label>
          <div className="input-group">
            <span className="input-group-text"><Icon name="search" /></span>
            <input id={`${baseId}-input`} type="text" className="form-control" autoFocus autoComplete="off"
              role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
              aria-activedescendant={open && active ? optionId(active.id) : undefined}
              placeholder="พิมพ์ชื่อหรือรหัสวัสดุ" value={query}
              onChange={(event) => { setQuery(event.target.value); setSelected(null); setActiveIndex(0); setOpen(true); }}
              onClick={() => setOpen(true)} onKeyDown={onKeyDown} />
          </div>
          <ul id={listId} role="listbox" aria-label="รายการวัสดุ" className={`dropdown-menu${open ? " show" : ""}`}>
            {matches.length === 0 && <li role="option" aria-selected="false" aria-disabled="true"
              className="dropdown-item-text text-body-secondary">ไม่พบวัสดุที่เพิ่มได้</li>}
            {matches.map((material) => <li key={material.id} id={optionId(material.id)} role="option"
              aria-selected={selected?.id === material.id}
              className={`dropdown-item${material.id === active?.id ? " active" : ""}`}
              onMouseDown={(event) => event.preventDefault()} onClick={() => choose(material)}
              onMouseMove={() => setActiveIndex(matches.indexOf(material))}>
              <span className="d-flex align-items-start gap-2">
                <Icon name="basket" className="flex-shrink-0 mt-1" />
                <span className="min-w-0">
                  <span className="d-block">{material.name}</span>
                  <small className="d-block opacity-75">รหัส {material.id} · คงเหลือ {material.stock} {material.unit ?? ""}</small>
                </span>
              </span>
            </li>)}
            {available.length > matches.length && !term && <li role="presentation" className="dropdown-item-text form-text">
              แสดง {maxResults} รายการแรก พิมพ์ค้นหาเพื่อกรอง</li>}
          </ul>
        </div>
        <div>
          <label className="form-label" htmlFor={`${baseId}-quantity`}>จำนวน{selected?.unit ? ` (${selected.unit})` : ""}</label>
          <input id={`${baseId}-quantity`} ref={quantityRef} type="number" min="0" step="any" className="form-control" value={quantity}
            aria-invalid={overStock || undefined} onChange={(event) => setQuantity(event.target.value)} />
          {overStock && <p className="form-text text-danger mb-0" role="alert">จำนวนเกินยอดคงเหลือ ({selected!.stock})</p>}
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
  const [confirming, setConfirming] = useState(false);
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
    setConfirming(true);
  }

  // Step 2: only after "ยืนยันส่ง" is the form data (remarks, lines) sent to the server action.
  function submit() {
    const form = formRef.current;
    if (!form || saving) return;
    const data = new FormData(form);
    for (const { materialId, quantity } of rows) {
      data.append("materialId", String(materialId));
      data.append("quantity", quantity);
    }
    setConfirming(false);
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

        <div className="d-flex flex-wrap column-gap-5 row-gap-2">
          <div><span className="text-body-secondary">วันที่ขอเบิก: </span><span className="fw-semibold">{dateLabel}</span></div>
          <div><span className="text-body-secondary">เลขที่ขอเบิก: </span><span className="fw-semibold">{numberLabel}</span></div>
        </div>

        <section className="x-grid request-lines mb-0" aria-labelledby="request-lines-heading">
          <div className="x-grid-head">
            <h2 className="h6 mb-0" id="request-lines-heading">รายการที่ขอเบิก</h2>
            {rows.length > 0 && <div className="x-toolbar d-flex flex-wrap align-items-center gap-2">
              <label htmlFor="line-search" className="visually-hidden">ค้นหารายการที่ขอเบิก</label>
              <input id="line-search" type="search" className="form-control form-control-sm w-auto"
                placeholder="ค้นหารายการ" value={lineFilter} onChange={(event) => setLineFilter(event.target.value)} />
              <button type="button" className="btn btn-sm btn-outline-primary" disabled={saving || rows.length >= maxLines}
                onClick={() => setAdding(true)}>เพิ่มรายการวัสดุ</button>
            </div>}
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
          {rows.length === 0 ? <div className="x-grid-empty d-flex flex-column align-items-center gap-2" role="status">
            <svg width="64" height="64" fill="currentColor" className="opacity-50" aria-hidden="true">
              <use href="/red-wyvern-ui-kit/icons/free.svg#cil-inbox" />
            </svg>
            <p className="mb-0 text-body-secondary">ยังไม่มีรายการวัสดุ</p>
            <button type="button" className="btn btn-primary" disabled={saving} onClick={() => setAdding(true)}>เพิ่มรายการวัสดุ</button>
          </div> : <RequestLinesGrid rows={gridRows} controls={{
            change: (id, quantity) => setRows((items) => items.map((item) => item.id === id ? { ...item, quantity } : item)),
            remove: setPendingRemoval,
          }} />}
        </section>

        <CardSection id="request-remarks-title" title="หมายเหตุ">
          <label className="visually-hidden" htmlFor="request-remarks">หมายเหตุ</label>
          <textarea className="form-control" id="request-remarks" name="remarks" rows={2}
            defaultValue={draft?.remarks} maxLength={200} placeholder="หมายเหตุเพิ่มเติม (ไม่เกิน 200 ตัวอักษร)" />
        </CardSection>
      </fieldset>
    </form>

      {adding && <AddMaterialModal materials={options.materials} taken={taken} onAdd={addMaterial} onClose={() => setAdding(false)} />}
      {confirming && <FormPopup title="ยืนยันการส่งใบขอเบิก" onClose={() => setConfirming(false)}>
        <CModalBody>
          <dl className="row mb-0">
            <dt className="col-sm-4">วันที่ขอเบิก</dt><dd className="col-sm-8">{dateLabel}</dd>
            <dt className="col-sm-4">จำนวนรายการ</dt><dd className="col-sm-8 mb-0">{rows.length.toLocaleString("th-TH")} รายการ</dd>
          </dl>
        </CModalBody>
        <CModalFooter>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setConfirming(false)}>ยกเลิก</button>
          <button type="button" className="btn btn-primary" onClick={submit}>ยืนยันส่ง</button>
        </CModalFooter>
      </FormPopup>}
    </>
  );
}

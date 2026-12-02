"use client";

import { SaveButtonLabel } from "@/app/save-button-label";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useRef, useState } from "react";
import { submitStockReceipt, type ReceivingState } from "./actions";

type Option = { id: number; name: string };
type Props = {
  requestId: string;
  today: string;
  fiscalYear: number;
  materials: (Option & { unit: string | null })[];
  suppliers: Option[];
};

export function ReceivingForm({ requestId, today, fiscalYear, materials, suppliers }: Props) {
  const router = useRouter();
  const [result, dispatch, saving] = useActionState<ReceivingState | null, FormData>(submitStockReceipt, null);
  const [lines, setLines] = useState([1]);
  const nextLine = useRef(2);

  if (result?.id) return <section className="card">
    <div className="card-body p-4">
      <p role="status" className="alert alert-success">{result.message} · รหัสเอกสารรับ {result.id}</p>
      <button type="button" className="btn btn-primary" onClick={() => router.refresh()}>รับเอกสารใหม่</button>
    </div>
  </section>;

  return <form method="post" className="d-grid gap-3" onSubmit={(event) => {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  }}>
    <fieldset disabled={saving} className="d-grid gap-3">
      <input type="hidden" name="requestId" value={requestId} />
      {result && <p className="alert alert-danger mb-0" role="alert">{result.message}</p>}
      <section className="x-grid mb-0" aria-labelledby="receipt-document-heading">
        <div className="x-grid-head material-section-heading justify-content-start">
          <h2 className="h6 mb-0" id="receipt-document-heading">เอกสารรับเข้า</h2>
        </div>
        <div className="row g-3 m-0 px-2 pb-3">
          <div className="col-sm-5"><label className="form-label" htmlFor="receipt-number">เลขที่เอกสาร *</label>
            <input className="form-control" id="receipt-number" name="documentNumber" maxLength={15} required /></div>
          <div className="col-sm-4"><label className="form-label" htmlFor="receipt-date">วันที่รับ *</label>
            <input className="form-control" id="receipt-date" type="date" name="receivedOn" defaultValue={today} required /></div>
          <div className="col-sm-3"><label className="form-label" htmlFor="receipt-year">ปีงบประมาณ</label>
            <input className="form-control bg-body-tertiary" id="receipt-year" value={fiscalYear} readOnly /></div>
          <div className="col-12"><label className="form-label" htmlFor="receipt-note">หมายเหตุ</label>
            <textarea className="form-control" id="receipt-note" name="details" maxLength={150} /></div>
        </div>
      </section>
      {lines.map((id, index) => <section className="x-grid mb-0" key={id} aria-labelledby={`receipt-line-${id}`}>
          <div className="x-grid-head material-section-heading justify-content-between">
            <h2 className="h6 mb-0" id={`receipt-line-${id}`}>รายการวัสดุ {index + 1}</h2>
            {lines.length > 1 && <button type="button" className="btn btn-sm btn-outline-danger"
              aria-label={`ลบรายการ ${index + 1}`} onClick={() => setLines((current) => current.filter((line) => line !== id))}>ลบรายการ</button>}
          </div>
          <div className="row g-3 m-0 px-2 pb-3">
            <div className="col-md-6"><label className="form-label" htmlFor={`material-${id}`}>วัสดุ *</label>
              <select className="form-select" id={`material-${id}`} name="materialId" defaultValue="" required>
                <option value="">เลือกวัสดุ</option>
                {materials.map((material) => <option key={material.id} value={material.id}>
                  {material.name}{material.unit ? ` (${material.unit})` : ""}
                </option>)}
              </select></div>
            <div className="col-md-6"><label className="form-label" htmlFor={`supplier-${id}`}>ผู้จำหน่าย *</label>
              <select className="form-select" id={`supplier-${id}`} name="supplierId" defaultValue="" required>
                <option value="">เลือกผู้จำหน่าย</option>
                {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
              </select></div>
            <div className="col-sm-4"><label className="form-label" htmlFor={`quantity-${id}`}>จำนวนรับ *</label>
              <input className="form-control" id={`quantity-${id}`} name="quantity" type="number" min="0" step="any" required /></div>
            <div className="col-sm-4"><label className="form-label" htmlFor={`price-${id}`}>ราคาต่อหน่วย (บาท) *</label>
              <input className="form-control" id={`price-${id}`} name="price" type="number" min="0" step="any" required /></div>
            <div className="col-sm-4"><label className="form-label" htmlFor={`source-${id}`}>รหัสพัสดุอ้างอิง</label>
              <input className="form-control" id={`source-${id}`} name="sourceItemId" maxLength={15} /></div>
          </div>
      </section>)}
      <div className="card">
        <div className="card-body d-flex flex-wrap justify-content-between gap-2 p-3">
          <button type="button" className="btn btn-outline-primary d-inline-flex align-items-center gap-2" disabled={lines.length >= 50} onClick={() => {
            const id = nextLine.current++;
            setLines((current) => [...current, id]);
          }}>
            <svg width="16" height="16" fill="currentColor" aria-hidden="true">
              <use href="/red-wyvern-ui-kit/icons/free.svg#cil-plus" />
            </svg>
            เพิ่มรายการวัสดุ
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <SaveButtonLabel pending={saving} label="บันทึกรับวัสดุ" />
          </button>
        </div>
      </div>
    </fieldset>
  </form>;
}

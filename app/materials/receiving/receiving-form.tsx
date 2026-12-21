"use client";

import { SaveButtonLabel } from "@/app/save-button-label";
import Link from "next/link";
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

const maxLines = 50;

function Icon({ name }: { name: string }) {
  return <svg width="16" height="16" fill="currentColor" aria-hidden="true">
    <use href={`/red-wyvern-ui-kit/icons/free.svg#cil-${name}`} />
  </svg>;
}

export function ReceivingForm({ requestId, today, fiscalYear, materials, suppliers }: Props) {
  const router = useRouter();
  const [result, dispatch, saving] = useActionState<ReceivingState | null, FormData>(submitStockReceipt, null);
  const [lines, setLines] = useState([1]);
  const nextLine = useRef(2);

  if (result?.id) return <section className="x-grid mb-0">
    <div className="x-grid-empty">
      <p role="status" className="alert alert-success d-inline-block mb-3">{result.message} · รหัสเอกสารรับ {result.id}</p>
      <div className="d-flex flex-wrap justify-content-center gap-2">
        <Link href={`/materials/receiving/history/${result.id}`} className="btn btn-outline-primary">ดูเอกสารรับเข้า</Link>
        <button type="button" className="btn btn-primary" onClick={() => router.refresh()}>+ บันทึกเอกสารใหม่</button>
      </div>
    </div>
  </section>;

  return <form method="post" className="receiving-entry" onSubmit={(event) => {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  }}>
    <fieldset disabled={saving} className="d-grid gap-3 border-0 p-0 m-0 min-w-0">
      <input type="hidden" name="requestId" value={requestId} />
      {result && <p className="alert alert-danger mb-0" role="alert">{result.message}</p>}

      <section className="card" aria-labelledby="receipt-document-heading">
        <div className="card-body">
          <h2 className="h5 mb-3" id="receipt-document-heading">เอกสารรับเข้า</h2>
          <div className="row g-3">
            <div className="col-md-4"><label className="form-label" htmlFor="receipt-number">เลขที่เอกสาร <span className="text-danger">*</span></label>
              <input className="form-control" id="receipt-number" name="documentNumber" maxLength={15} required /></div>
            <div className="col-md-4"><label className="form-label" htmlFor="receipt-date">วันที่รับ <span className="text-danger">*</span></label>
              <input className="form-control" id="receipt-date" type="date" name="receivedOn" defaultValue={today} required /></div>
            <div className="col-md-4"><label className="form-label" htmlFor="receipt-year">ปีงบประมาณ</label>
              <input className="form-control bg-body-tertiary" id="receipt-year" value={fiscalYear} readOnly /></div>
            <div className="col-12"><label className="form-label" htmlFor="receipt-note">หมายเหตุ</label>
              <textarea className="form-control" id="receipt-note" name="details" rows={2} maxLength={150}
                placeholder="เช่น เลขที่ใบส่งของ หรือรายละเอียดเพิ่มเติม" /></div>
          </div>
        </div>
      </section>

      <section className="x-grid mb-0 receiving-lines" aria-labelledby="receipt-lines-heading">
        <div className="x-grid-head px-3 py-3 d-flex flex-wrap align-items-center gap-2">
          <h2 className="h5 mb-0 me-auto" id="receipt-lines-heading">รายการวัสดุที่รับ <span className="text-body-secondary fs-6 fw-normal">({lines.length} รายการ)</span></h2>
          <button type="button" className="btn btn-outline-primary d-inline-flex align-items-center gap-2" disabled={lines.length >= maxLines}
            onClick={() => {
              const id = nextLine.current++;
              setLines((current) => [...current, id]);
            }}>
            <Icon name="plus" />เพิ่มรายการวัสดุ
          </button>
        </div>
        <div className="receiving-line receiving-line-head" aria-hidden="true">
          <span>#</span><span>วัสดุ</span><span>ผู้จำหน่าย</span><span>จำนวนรับ</span><span>ราคาต่อหน่วย (บาท)</span><span>รหัสพัสดุอ้างอิง</span><span />
        </div>
        {lines.map((id, index) => <div className="receiving-line" key={id} role="group" aria-label={`รายการวัสดุ ${index + 1}`}>
          <span className="receiving-line-no">{index + 1}</span>
          <div><label className="form-label" htmlFor={`material-${id}`}>วัสดุ <span className="text-danger">*</span></label>
            <select className="form-select" id={`material-${id}`} name="materialId" defaultValue="" required>
              <option value="">เลือกวัสดุ</option>
              {materials.map((material) => <option key={material.id} value={material.id}>
                {material.name}{material.unit ? ` (${material.unit})` : ""}
              </option>)}
            </select></div>
          <div><label className="form-label" htmlFor={`supplier-${id}`}>ผู้จำหน่าย <span className="text-danger">*</span></label>
            <select className="form-select" id={`supplier-${id}`} name="supplierId" defaultValue="" required>
              <option value="">เลือกผู้จำหน่าย</option>
              {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
            </select></div>
          <div><label className="form-label" htmlFor={`quantity-${id}`}>จำนวนรับ <span className="text-danger">*</span></label>
            <input className="form-control text-end" id={`quantity-${id}`} name="quantity" type="number" min="0" step="any" required /></div>
          <div><label className="form-label" htmlFor={`price-${id}`}>ราคาต่อหน่วย (บาท) <span className="text-danger">*</span></label>
            <input className="form-control text-end" id={`price-${id}`} name="price" type="number" min="0" step="any" required /></div>
          <div><label className="form-label" htmlFor={`source-${id}`}>รหัสพัสดุอ้างอิง</label>
            <input className="form-control" id={`source-${id}`} name="sourceItemId" maxLength={15} /></div>
          <div className="receiving-line-remove">
            {lines.length > 1 && <button type="button" className="btn btn-sm btn-ghost-danger request-line-action"
              aria-label={`ลบรายการ ${index + 1}`} title="ลบรายการ"
              onClick={() => setLines((current) => current.filter((line) => line !== id))}>
              <Icon name="trash" />
            </button>}
          </div>
        </div>)}
      </section>

      <div className="receiving-actions">
        <span className="text-body-secondary me-auto">ตรวจสอบจำนวนและราคาให้ถูกต้องก่อนบันทึก</span>
        <Link href="/materials/receiving" className="btn btn-outline-secondary">ยกเลิก</Link>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <SaveButtonLabel pending={saving} label="บันทึกรับวัสดุ" />
        </button>
      </div>
    </fieldset>
  </form>;
}

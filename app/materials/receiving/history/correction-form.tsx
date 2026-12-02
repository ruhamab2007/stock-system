"use client";

import { SaveButtonLabel } from "@/app/save-button-label";
import { startTransition, useActionState } from "react";
import { saveReceiptCorrection, type CorrectionState } from "./actions";

export function CorrectionForm({ receiptId, lotId, quantity, price }: {
  receiptId: number; lotId: number; quantity: number; price: number;
}) {
  const [state, dispatch, saving] = useActionState<CorrectionState | null, FormData>(saveReceiptCorrection, null);
  return <form method="post" onSubmit={(event) => {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  }}>
    <fieldset className="row g-3" disabled={saving}>
      <input type="hidden" name="receiptId" value={receiptId} />
      <input type="hidden" name="lotId" value={lotId} />
      <input type="hidden" name="previousQuantity" value={quantity} />
      <input type="hidden" name="previousPrice" value={price} />
      {state && <div className="col-12"><p className={`alert alert-${state.success ? "success" : "warning"} mb-0`}
        role={state.success ? "status" : "alert"}>{state.message}</p></div>}
      <div className="col-sm-3">
        <label className="form-label" htmlFor={`quantity-${lotId}`}>จำนวนรับ *</label>
        <input className="form-control" id={`quantity-${lotId}`} name="quantity" type="number"
          min="0" step="any" defaultValue={quantity} required />
      </div>
      <div className="col-sm-4">
        <label className="form-label" htmlFor={`cost-${lotId}`}>ราคาต่อหน่วย (บาท) *</label>
        <input className="form-control" id={`cost-${lotId}`} name="price" type="number"
          min="0" step="any" defaultValue={price} required />
      </div>
      <div className="col-sm-5">
        <label className="form-label" htmlFor={`reason-${lotId}`}>เหตุผลการแก้ไข *</label>
        <input className="form-control" id={`reason-${lotId}`} name="reason" maxLength={250} required />
      </div>
      <div className="col-12 text-end">
        <button className="btn btn-sm btn-outline-primary" type="submit" disabled={saving}>
          <SaveButtonLabel pending={saving} label="บันทึกการแก้ไข" />
        </button>
      </div>
    </fieldset>
  </form>;
}

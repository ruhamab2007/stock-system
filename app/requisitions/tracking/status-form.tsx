"use client";

import { SaveButtonLabel } from "@/app/save-button-label";
import { startTransition, useActionState, useState } from "react";
import { statusLabels, type RequestStatus } from "@/lib/requisitions/status";
import { updateRequestStatus } from "./actions";

/** `card` wraps the form in its own titled card (request detail page); without it the form keeps its plain divider look. */
export function StatusForm({ id, revision, current, card = false }: { id: number; revision: number; current: RequestStatus; card?: boolean }) {
  const [state, action, saving] = useActionState(updateRequestStatus, null);
  const [selection, setSelection] = useState<{ revision: number; status: string }>({ revision, status: current });
  const status = selection.revision === revision ? selection.status : current;
  const canSave = status !== current && !saving;
  if (!state && (current === "C" || current === "F")) return null;
  const form = <form method="post" className={card ? undefined : "border-top pt-3"} onSubmit={(event) => {
    event.preventDefault();
    if (!canSave || current === "C" || current === "F") return;
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }}>
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="revision" value={revision} />
    {state && <p role={state.success ? "status" : "alert"} className={`alert alert-${state.success ? "success" : "warning"}`}>{state.message}</p>}
    {current !== "C" && current !== "F" && <fieldset className="row g-2 align-items-end" disabled={saving}>
      <div className="col-sm">
        <label className="form-label" htmlFor="next-status">สถานะใหม่</label>
        <select id="next-status" name="status" className="form-select" value={status}
          aria-describedby="status-change-help"
          onChange={(event) => setSelection({ revision, status: event.target.value })}>
          {(["N", "P", "R", "C"] as const).map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
        </select>
      </div>
      <div className="col-sm-auto"><button type="submit" className="btn btn-primary" disabled={!canSave}>
        <SaveButtonLabel pending={saving} label="บันทึกสถานะ" />
      </button></div>
      <p className="form-text mb-0" id="status-change-help">เลือกสถานะใหม่ก่อนบันทึก เมื่อยกเลิก ระบบจะนำใบขอเบิกออกจากคิวจ่าย</p>
    </fieldset>}
  </form>;
  if (!card) return form;
  return <section className="card" aria-labelledby="status-form-title">
    <div className="card-body">
      <h3 className="h6 mb-3" id="status-form-title">จัดการสถานะ</h3>
      {form}
    </div>
  </section>;
}

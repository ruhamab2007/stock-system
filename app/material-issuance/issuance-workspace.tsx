"use client";

import { SaveButtonLabel } from "@/app/save-button-label";
import { useRouter } from "next/navigation";
import { CModalBody, CModalFooter } from "@coreui/react";
import { startTransition, useActionState, useState, useTransition } from "react";
import { FormPopup } from "./form-popup";
import { IssuanceDetails, IssuanceLines } from "./issuance-fields";
import { loadPendingRequisition } from "./load-pending-requisition";
import { submitIssuance, type SubmissionResult } from "./submit-issuance";

type PendingOption = {
  id: number;
  number: string;
  fiscalYear: string;
  materials: string;
};

type WorkspaceProps = {
  pending: PendingOption[];
  initialSelection: Awaited<ReturnType<typeof loadPendingRequisition>>;
  initialMissing: boolean;
  issuedDate: string;
};

const emailMessages = {
  accepted: "เซิร์ฟเวอร์อีเมลรับข้อความแจ้งผู้ขอเบิกแล้ว",
  skipped: "ไม่ได้แจ้งผู้ขอเบิกทางอีเมลตามตัวเลือก",
  "no-address": "แจ้งอีเมลไม่สำเร็จ เพราะไม่พบอีเมลที่ใช้ได้ของผู้ขอเบิก",
  unavailable: "แจ้งอีเมลไม่สำเร็จ เพราะยังไม่ได้ตั้งค่าการส่งอีเมลครบ",
  failed: "แจ้งผู้ขอเบิกทางอีเมลไม่สำเร็จ",
};

export function IssuanceWorkspace({ pending, initialSelection, initialMissing, issuedDate }: WorkspaceProps) {
  const router = useRouter();
  const [selection, setSelection] = useState(initialSelection);
  const [searchVersion, setSearchVersion] = useState(0);
  const [searchError, setSearchError] = useState(initialMissing ? "ใบขอเบิกนี้ไม่อยู่ในรายการรอจ่ายแล้ว" : "");
  const [searching, startSearch] = useTransition();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [invalidQuantity, setInvalidQuantity] = useState(false);
  const [submission, dispatch, saving] = useActionState<{ version: number; result: SubmissionResult } | null, FormData>(
    async (_previous, data) => {
      try {
        const next = await submitIssuance(data);
        if ((next.kind === "stale" || next.kind === "stock") && selection) {
          try {
            setSelection(await loadPendingRequisition(selection.requisition.id));
          } catch {
            // Keep the last loaded selection so the submission result remains visible.
          }
        }
        if (next.kind !== "error") router.refresh();
        return { version: searchVersion, result: next };
      } catch {
        return { version: searchVersion, result: { kind: "error", message: "ไม่ได้รับผลการบันทึก กรุณาตรวจสถานะใบขอเบิกก่อนลองใหม่" } };
      }
    },
    null,
  );
  const result = submission?.version === searchVersion ? submission.result : null;
  const selectedId = selection?.requisition.id;
  const hasLines = selection?.requisition.lines.some((line) => line.status !== "C") ?? false;
  const saved = result?.kind === "saved";
  const options = saved ? pending.filter(({ id }) => id !== selectedId) : pending;
  const activeId = saved ? undefined : selectedId;

  return <div className="d-grid gap-3">
    {result && (saved || !detailsOpen || !activeId) && <p className={`alert alert-${saved ? "success" : "warning"} mb-0`} role={saved ? "status" : "alert"}>
      {result.message}
    </p>}
    {result?.kind === "saved" && result.email && (
      <p className={`alert alert-${result.email === "accepted" || result.email === "skipped" ? "info" : "warning"} mb-0`} role="status">
        {emailMessages[result.email]}
      </p>
    )}
    <form className="card card-body material-search" onSubmit={(event) => {
      event.preventDefault();
      if (searching || saving) return;
      const id = Number(new FormData(event.currentTarget).get("requisition"));
      setSearchError("");
      startSearch(async () => {
        try {
          const next = await loadPendingRequisition(id);
          setSelection(next);
          setSearchVersion((version) => version + 1);
          setDetailsOpen(false);
          setInvalidQuantity(false);
          if (!next) setSearchError("ใบขอเบิกนี้ไม่อยู่ในรายการรอจ่ายแล้ว");
        } catch {
          setSearchError("โหลดข้อมูลใบขอเบิกไม่สำเร็จ กรุณาลองใหม่");
        }
      });
    }}>
      <div className="d-flex flex-wrap align-items-center justify-content-start gap-2">
        <label className="text-nowrap" htmlFor="requisition">เลขที่ใบขอเบิก</label>
        <select key={activeId ?? "unselected"} className="form-select form-select-sm issuance-requisition-select"
          id="requisition" name="requisition" defaultValue={activeId ?? ""}
          disabled={!options.length || saving || searching} required>
          <option value="">{options.length ? "เลือกใบขอเบิกที่รอจ่าย" : "ไม่มีใบเบิกรอจ่ายวัสดุ"}</option>
          {options.map(({ id, number, fiscalYear, materials }) => <option key={id} value={id}>
            {number}/{fiscalYear}{materials ? ` · ${materials}` : ""}
          </option>)}
        </select>
        <button className="btn btn-sm btn-outline-primary" type="submit" disabled={!options.length || saving || searching}>
          {searching ? "กำลังค้นหา…" : "ค้นหา"}
        </button>
      </div>
    </form>
    {searchError && <p className="alert alert-warning mb-0" role="status">{searchError}</p>}
    <section className="x-grid mb-0" aria-labelledby="issuance-heading">
      <div className="x-grid-head material-section-heading justify-content-between">
        <h2 id="issuance-heading" className="h6 mb-0">รายการวัสดุที่จ่าย</h2>
        <button type="button" className="btn btn-sm btn-primary ms-auto" aria-haspopup="dialog"
          disabled={!activeId || saving || searching} onClick={() => {
            setInvalidQuantity(false);
            setDetailsOpen(true);
          }}>บันทึกการจ่ายวัสดุ</button>
      </div>
      <form id="issuance-form" key={`${activeId ?? "unselected"}:${searchVersion}`} method="post" onInvalid={(event) => {
        if (!detailsOpen || !(event.target instanceof HTMLInputElement) || !event.target.name.startsWith("quantity[")) return;
        event.preventDefault();
        setInvalidQuantity(true);
      }} onSubmit={(event) => {
        event.preventDefault();
        if (!detailsOpen || !activeId || saving || searching || !hasLines) return;
        setInvalidQuantity(false);
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}>
        <fieldset disabled={!activeId || saving || searching} aria-busy={saving || searching}>
          <input type="hidden" name="requisitionId" value={activeId} />
          {saved ? null : <IssuanceLines requisition={selection?.requisition ?? null} />}
        </fieldset>
      </form>
    </section>
    {activeId && selection && <FormPopup key={searchVersion} title="บันทึกการจ่ายวัสดุ" visible={detailsOpen} unmountOnClose={false}
      onClose={() => setDetailsOpen(false)}>
      <CModalBody className="issuance-editor">
        {invalidQuantity && <p className="alert alert-warning" role="alert">
          กรุณากลับไปรายการวัสดุและตรวจสอบจำนวนจ่ายจริง
        </p>}
        {result && <p className="alert alert-warning" role="alert">{result.message}</p>}
        <fieldset disabled={saving || searching}>
          <IssuanceDetails requisition={selection.requisition} people={selection.people} issuedDate={issuedDate} formId="issuance-form" />
        </fieldset>
      </CModalBody>
      <CModalFooter>
        <button type="button" className="btn btn-outline-secondary" disabled={saving}
          onClick={() => setDetailsOpen(false)}>กลับไปรายการวัสดุ</button>
        <button type="submit" form="issuance-form" className="btn btn-primary" disabled={saving || !hasLines}>
          <SaveButtonLabel pending={saving} label="บันทึก" />
        </button>
      </CModalFooter>
    </FormPopup>}
  </div>;
}

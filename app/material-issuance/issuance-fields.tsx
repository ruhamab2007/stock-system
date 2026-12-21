import type { readPendingRequisition } from "@/lib/material-issuance/read-requisitions";
import { materialsLine } from "@/lib/requisitions/material-summary";
import { MaterialGrid } from "./material-grid";

type Requisition = NonNullable<Awaited<ReturnType<typeof readPendingRequisition>>>;

const thaiDate = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "long",
  timeZone: "Asia/Bangkok",
});
export function IssuanceDetails({ requisition, people, issuedDate, formId }: {
  requisition: Requisition | null;
  people: readonly { id: string; name: string }[];
  issuedDate: string;
  formId: string;
}) {
  const date = requisition ? new Date(`${requisition.requestedAt.slice(0, 10)}T00:00:00+07:00`) : null;
  const details = [
    ["วันที่ขอเบิก", date && !Number.isNaN(date.getTime()) ? thaiDate.format(date) : null],
    ["ผู้ขอเบิก", requisition?.requesterName ?? requisition?.requesterId],
    ["หน่วยงาน", requisition?.departmentName ?? requisition?.departmentId],
    ["รายการวัสดุ", requisition && materialsLine(requisition.lines.map((line) => line.materialName))],
    ["หมายเหตุ", requisition?.remarks],
  ];
  return (
    <>
      <dl className="issuance-history-fields mb-0">
        {details.map(([label, value]) => (
          <div className="material-field" key={label}>
            <dt>{label}</dt><dd className="mb-0">{requisition ? value || "—" : null}</dd>
          </div>
        ))}
      </dl>
      <div className="issuance-history-fields">
        <div className="material-field material-field-short issuance-history-handoff">
          <label className="form-label" htmlFor="issued-at">วันที่เบิก *</label>
          <input id="issued-at" name="issuedAt" form={formId} className="form-control form-control-sm"
            type="date" defaultValue={issuedDate} required />
        </div>
        <div className="material-field material-field-short issuance-history-handoff">
          <label className="form-label" htmlFor="recipient">ผู้มารับของ *</label>
          <select id="recipient" name="recipient" form={formId} className="form-select form-select-sm"
            defaultValue={people.some(({ id }) => id === requisition?.requesterId) ? requisition?.requesterId : ""} required>
            <option value="">{people.length ? "เลือกผู้มารับของ" : "ไม่พบรายชื่อผู้มารับของ"}</option>
            {people.map(({ id, name }) => <option key={id} value={id}>{name || id}</option>)}
          </select>
        </div>
      </div>
    </>
  );
}

export function IssuanceLines({ requisition }: {
  requisition: Requisition | null;
}) {
  const rows = (requisition?.lines ?? []).filter((line) => line.status !== "C").map((line) => ({
    id: line.id,
    name: line.materialName || `วัสดุ #${line.materialId}`,
    unit: line.unit || "—",
    requested: line.requestedQuantity,
    available: line.stockQuantity,
    issued: line.status === "F",
    lots: line.lots,
  }));

  return (
    <>
      <MaterialGrid rows={rows} />
      <div className="border-top bg-body-tertiary px-3 py-3">
        <div className="form-check mb-0">
          <input
            className="form-check-input"
            id="notify-preview"
            type="checkbox"
            aria-describedby="notify-preview-description"
          />
          <label className="form-check-label" htmlFor="notify-preview">แจ้งผู้ขอเบิกทางอีเมลให้มารับวัสดุ</label>
          <p className="form-text mb-0" id="notify-preview-description">
            โหมดจำลอง · ไม่มีการส่งอีเมลจริง
          </p>
        </div>
      </div>
    </>
  );
}

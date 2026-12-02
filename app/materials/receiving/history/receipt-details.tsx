import type { readReceipt } from "@/lib/material-catalog/receiving-history";
import { CorrectionForm } from "./correction-form";

const dateFormat = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });

export function displayDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00+07:00`);
  return Number.isFinite(date.getTime()) ? dateFormat.format(date) : "—";
}

export function ReceiptDetails({ data, lotId }: {
  data: NonNullable<Awaited<ReturnType<typeof readReceipt>>>;
  lotId?: number;
}) {
  const { receipt } = data;
  const lots = lotId === undefined ? data.lots : data.lots.filter((lot) => lot.id === lotId);
  const corrections = lotId === undefined ? data.corrections : data.corrections.filter((entry) => entry.lotId === lotId);
  return <section className="d-grid gap-3" aria-labelledby="receipt-detail-heading">
    <div className="card"><div className="card-body p-4 issuance-details">
      <h2 className="h5" id="receipt-detail-heading">เอกสารรับ {receipt.number || `#${receipt.id}`}</h2>
      <dl className="row mb-0">
        <dt className="col-sm-4">วันที่รับ</dt><dd className="col-sm-8">{displayDate(receipt.date)}</dd>
        <dt className="col-sm-4">หน่วยงาน</dt><dd className="col-sm-8">{receipt.department || "—"}</dd>
        <dt className="col-sm-4">ผู้บันทึกรับ</dt><dd className="col-sm-8">{receipt.staff || "—"}</dd>
        <dt className="col-sm-4">หมายเหตุ</dt><dd className="col-sm-8 mb-0">{receipt.details || "—"}</dd>
      </dl>
    </div></div>
    {!lots.length && <p role="status" className="alert alert-info mb-0">เอกสารนี้ไม่มีรายการล็อต</p>}
    {lots.map((lot) => {
      const editable = !lot.hasHistory && lot.remaining === lot.quantity;
      return <section key={lot.id} className="card" aria-labelledby={`lot-heading-${lot.id}`}>
        <div className="card-body p-4">
          <h3 className="h6" id={`lot-heading-${lot.id}`}>ล็อต {lot.id} · {lot.material ?? `วัสดุ #${lot.materialId}`}</h3>
          <p className="mb-3">
            {lot.supplier ?? "ไม่ระบุผู้จำหน่าย"} · รับ {lot.quantity} · คงเหลือ {lot.remaining} · ราคาต่อหน่วย {lot.price} บาท
          </p>
          {editable
            ? <CorrectionForm receiptId={receipt.id} lotId={lot.id} quantity={lot.quantity} price={lot.price} />
            : <p className="text-body-secondary mb-0">ล็อตนี้เคยจ่ายหรือยอดคงเหลือต่างจากจำนวนรับ จึงแก้จำนวนและราคาไม่ได้</p>}
        </div>
      </section>;
    })}
    {corrections.length > 0 && <section className="card" aria-labelledby="correction-history-heading">
      <div className="card-body p-4 issuance-details">
        <h3 className="h6" id="correction-history-heading">ประวัติการแก้ไข</h3>
        <ul className="list-group list-group-flush">
          {corrections.map((entry) => <li key={entry.id} className="list-group-item px-0">
            <strong>ล็อต {entry.lotId}</strong> · {entry.date} · เจ้าหน้าที่ {entry.staff}
            <div>จำนวน {entry.oldQuantity} → {entry.newQuantity} · ราคาต่อหน่วย {entry.oldPrice} → {entry.newPrice} บาท</div>
            <div>{entry.reason}</div>
          </li>)}
        </ul>
      </div>
    </section>}
  </section>;
}

import Link from "next/link";
import { auditPageSize, listAuditMaterials, readReceivingAudit } from "@/lib/material-catalog/receiving-audit";
import { readReceipt } from "@/lib/material-catalog/receiving-history";
import { ReceiptDetails } from "./history/receipt-details";
import { ReceiptPopup } from "./history/receipt-popup";
import { IssueAuditGrid, ReceiptAuditGrid } from "./receiving-audit-grid";

const path = "/materials/receiving";
const years = Array.from({ length: 100 }, (_, index) => 2500 + index);
const quantity = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 8 });
type Filters = Record<string, string | string[] | undefined>;

function positiveInteger(value: Filters[string]) {
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) return undefined;
  const number = Number(value);
  return number > 0 && number <= 2_147_483_647 ? number : undefined;
}

function AuditPager({ page, hasNext, href, label }: {
  page: number; hasNext: boolean; href: (page: number) => string; label: string;
}) {
  if (page === 1 && !hasNext) return null;
  return <nav className="x-listfoot justify-content-end gap-2" aria-label={label}>
    {page > 1 && <Link className="btn btn-sm btn-outline-secondary" href={href(page - 1)}>หน้าก่อน</Link>}
    <span>หน้า {page}</span>
    {hasNext && <Link className="btn btn-sm btn-outline-secondary" href={href(page + 1)}>หน้าถัดไป</Link>}
  </nav>;
}

export async function ReceivingAudit({ filters, currentYear }: { filters: Filters; currentYear: number }) {
  const requestedYear = positiveInteger(filters.year);
  const year = requestedYear && requestedYear >= 2500 && requestedYear <= 2599 ? requestedYear : currentYear;
  const materialId = positiveInteger(filters.material);
  const receiptPage = positiveInteger(filters.receiptPage) ?? 1;
  const issuePage = positiveInteger(filters.issuePage) ?? 1;
  const receiptId = materialId ? positiveInteger(filters.receipt) : undefined;
  const lotId = receiptId ? positiveInteger(filters.lot) : undefined;
  let materials: Awaited<ReturnType<typeof listAuditMaterials>>;
  let audit: Awaited<ReturnType<typeof readReceivingAudit>>;
  let receiptDetails: Awaited<ReturnType<typeof readReceipt>> = null;
  try {
    [materials, audit] = await Promise.all([
      listAuditMaterials(),
      materialId ? readReceivingAudit(year, materialId, receiptPage, issuePage) : { receipts: [], issues: [] },
    ]);
    if (receiptId && audit.receipts.slice(0, auditPageSize).some((row) => (
      row.receiptId === receiptId && (lotId === undefined || row.id === lotId)
    ))) {
      receiptDetails = await readReceipt(receiptId);
    }
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดรายการรับเข้าและจ่ายวัสดุไม่สำเร็จ กรุณาลองใหม่</p>;
  }
  const material = materials.find(({ id }) => id === materialId);
  const href = (received: number, issued: number, anchor?: string) =>
    `${path}?year=${year}&material=${materialId}&receiptPage=${received}&issuePage=${issued}${anchor ? `#${anchor}` : ""}`;
  const auditHref = href(receiptPage, issuePage);

  return <div className="receiving-audit d-grid gap-3">
    {receiptId && <ReceiptPopup key={`${receiptId}:${lotId ?? ""}`} closeHref={auditHref}>
      {receiptDetails ? <ReceiptDetails data={receiptDetails} lotId={lotId} /> :
        <p className="alert alert-warning mb-0" role="alert">ไม่พบเอกสารรับเข้า</p>}
    </ReceiptPopup>}
    <div className="card card-body material-search">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 gap-lg-4">
        <form method="get" action={path} key={`${year}-${material?.id ?? ""}`}
          className="d-flex flex-wrap align-items-center gap-3 mw-100">
          <div className="d-flex align-items-center gap-2">
            <label className="text-nowrap" htmlFor="audit-year">ปีงบประมาณ</label>
            <select className="form-select form-select-sm w-auto" id="audit-year" name="year" defaultValue={year}>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </div>
          <div className="d-flex align-items-center gap-2 mw-100">
            <label className="visually-hidden" htmlFor="audit-material">ชื่อวัสดุ</label>
            <select className="form-select form-select-sm audit-material" id="audit-material" name="material"
              defaultValue={material?.id ?? ""} required>
              <option value="">เลือกวัสดุ</option>
              {materials.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
            </select>
          </div>
          <button type="submit" className="btn btn-sm btn-outline-primary" disabled={!materials.length}>ค้นหา</button>
        </form>
        <div className="d-flex flex-wrap justify-content-end gap-2 ms-auto">
          <Link href="/materials/receiving/history" className="btn btn-sm btn-outline-secondary">ประวัติรับเข้า</Link>
          <Link href={`${path}?view=entry`} className="btn btn-sm btn-primary">บันทึกรับเข้า</Link>
        </div>
      </div>
    </div>
    <section className="x-grid mb-0" id="audit-receipts" aria-labelledby="audit-receipts-heading">
      <div className="x-grid-head material-section-heading justify-content-start">
        <h2 className="h6 mb-0" id="audit-receipts-heading">ตรวจสอบการนำเข้าวัสดุ</h2>
      </div>
      <p className="text-body-secondary border-bottom px-3 py-2 mb-0">
        จำนวนคงเหลือในคลังปัจจุบัน <strong className="text-body">
          {material ? `${quantity.format(material.stock)} ${material.unit ?? ""}` : "—"}
        </strong>
      </p>
      <ReceiptAuditGrid rows={audit.receipts.slice(0, auditPageSize)} selected={Boolean(material)} showBaseHref={auditHref} />
      <AuditPager page={receiptPage} hasNext={audit.receipts.length > auditPageSize} label="หน้ารายการรับเข้า"
        href={(page) => href(page, issuePage, "audit-receipts")} />
    </section>
    <section className="x-grid mb-0" id="audit-issues" aria-labelledby="audit-issues-heading">
      <div className="x-grid-head material-section-heading justify-content-start">
        <h2 className="h6 mb-0" id="audit-issues-heading">ตรวจสอบการจ่ายวัสดุ</h2>
      </div>
      <IssueAuditGrid rows={audit.issues.slice(0, auditPageSize)} selected={Boolean(material)} />
      <AuditPager page={issuePage} hasNext={audit.issues.length > auditPageSize} label="หน้ารายการจ่าย"
        href={(page) => href(receiptPage, page, "audit-issues")} />
    </section>
  </div>;
}

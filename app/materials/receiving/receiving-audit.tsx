import Link from "next/link";
import { redirect } from "next/navigation";
import { listAuditMaterials, readReceivingAudit, type AuditTab } from "@/lib/material-catalog/receiving-audit";
import { readStaffPeople } from "@/lib/material-issuance/staff-people";
import { HistoryPager } from "../../requisitions/history-pager";
import { formatRequestDate } from "../../requisitions/request-links";
import { IssueAuditGrid, ReceiptAuditGrid } from "./receiving-audit-grid";

const path = "/materials/receiving";
const defaultPageSize = 8;
const maxPageSize = 100;
const quantity = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 8 });
type Filters = Record<string, string | string[] | undefined>;

function positiveInteger(value: Filters[string]) {
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) return undefined;
  const number = Number(value);
  return number > 0 && number <= 2_147_483_647 ? number : undefined;
}

const tabs = [
  { key: "receipts", label: "ตรวจสอบการนำเข้าวัสดุ" },
  { key: "issues", label: "ตรวจสอบการจ่ายวัสดุ" },
] as const satisfies readonly { key: AuditTab; label: string }[];

export async function ReceivingAudit({ filters, currentYear }: { filters: Filters; currentYear: number }) {
  // Former popup links (?receipt=&lot=) now open the real receipt page.
  const legacyReceipt = positiveInteger(filters.receipt);
  if (legacyReceipt) {
    const lot = positiveInteger(filters.lot);
    redirect(`${path}/history/${legacyReceipt}${lot ? `?lot=${lot}` : ""}`);
  }
  const tab: AuditTab = filters.tab === "issues" ? "issues" : "receipts";
  const requestedYear = positiveInteger(filters.year);
  const year = requestedYear && requestedYear >= 2500 && requestedYear <= 2599 ? requestedYear : currentYear;
  const materialId = positiveInteger(filters.material);
  const requestedSize = positiveInteger(filters.size) ?? defaultPageSize;
  const pageSize = requestedSize <= maxPageSize ? requestedSize : defaultPageSize;
  const requestedPage = positiveInteger(filters.page) ?? 1;
  const years = Array.from({ length: Math.max(currentYear, year) - 2549 + 1 }, (_, index) => Math.max(currentYear, year) - index);
  let materials: Awaited<ReturnType<typeof listAuditMaterials>>;
  let audit: Awaited<ReturnType<typeof readReceivingAudit>> | undefined;
  try {
    [materials, audit] = await Promise.all([
      listAuditMaterials(),
      materialId ? readReceivingAudit(year, materialId, tab, requestedPage, pageSize) : undefined,
    ]);
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดรายการรับเข้าและจ่ายวัสดุไม่สำเร็จ กรุณาลองใหม่</p>;
  }
  const material = materials.find(({ id }) => id === materialId);
  const href = (target: AuditTab, page = 1, size = pageSize) => {
    const params = new URLSearchParams();
    if (target === "issues") params.set("tab", target);
    params.set("year", String(year));
    if (material) params.set("material", String(material.id));
    if (page > 1) params.set("page", String(page));
    if (size !== defaultPageSize) params.set("size", String(size));
    return `${path}?${params}`;
  };
  const people = tab === "issues" && audit ? await readStaffPeople(audit.issues.map(({ requester }) => requester)) : new Map();
  const emptyMessage = material ? "ไม่พบรายการในปีงบประมาณที่เลือก" : "เลือกปีงบประมาณและวัสดุเพื่อค้นหา";

  return <section className="x-grid receiving-audit" aria-label="ตรวจสอบรับ–จ่ายวัสดุ">
    <nav className="d-flex flex-wrap gap-2 px-3 py-3 border-bottom" aria-label="ประเภทรายการ">
      {tabs.map(({ key, label }) => {
        const active = key === tab;
        return <Link key={key} href={href(key)} scroll={false}
          className={`request-tab badge rounded-pill d-inline-flex align-items-center gap-2 text-decoration-none ${active ? "text-bg-primary" : "border border-primary text-primary bg-body"}`}
          aria-current={active ? "page" : undefined}>
          {label}
          {audit && <span className={`badge rounded-pill ${active ? "bg-body text-primary" : "text-bg-primary"}`}>
            {audit.totals[key].toLocaleString("th-TH")}
          </span>}
        </Link>;
      })}
    </nav>
    <div className="x-grid-head px-3 py-3 d-flex flex-wrap gap-2 align-items-start">
      <form method="get" action={path} role="search" key={`${tab}-${year}-${material?.id ?? ""}`}
        className="d-flex flex-wrap align-items-center gap-2 flex-grow-1">
        {tab === "issues" && <input type="hidden" name="tab" value="issues" />}
        <label className="visually-hidden" htmlFor="audit-year">ปีงบประมาณ</label>
        <select className="form-select w-auto" id="audit-year" name="year" defaultValue={year}>
          {years.map((option) => <option key={option} value={option}>ปีงบประมาณ {option}</option>)}
        </select>
        <label className="visually-hidden" htmlFor="audit-material">ชื่อวัสดุ</label>
        <select className="form-select audit-material" id="audit-material" name="material"
          defaultValue={material?.id ?? ""} required>
          <option value="">เลือกวัสดุ</option>
          {materials.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        </select>
        <button type="submit" className="btn btn-outline-secondary" disabled={!materials.length}>ค้นหา</button>
      </form>
      <div className="d-flex flex-wrap gap-2">
        <Link href={`${path}/history`} className="btn btn-outline-secondary">ประวัติรับเข้า</Link>
        <Link href={`${path}?view=entry`} className="btn btn-primary">+ บันทึกรับเข้า</Link>
      </div>
    </div>
    {material && <p className="text-body-secondary border-bottom px-3 py-2 mb-0">
      จำนวนคงเหลือในคลังปัจจุบัน <strong className="text-body">{quantity.format(material.stock)} {material.unit ?? ""}</strong>
    </p>}
    {tab === "receipts"
      ? <ReceiptAuditGrid emptyMessage={emptyMessage} rows={(audit?.receipts ?? []).map((row) => ({
        id: row.id, date: formatRequestDate(row.date), documentNumber: row.documentNumber || (row.receiptId ? `#${row.receiptId}` : "—"),
        supplier: row.supplier ?? "—", quantity: row.quantity, price: row.price, amount: row.quantity * row.price, remaining: row.remaining,
        href: row.receiptId ? `${path}/history/${row.receiptId}?lot=${row.id}` : undefined,
        ariaLabel: row.documentNumber ?? undefined,
      }))} />
      : <IssueAuditGrid emptyMessage={emptyMessage} rows={(audit?.issues ?? []).map((row) => {
        const person = row.requester ? people.get(row.requester) : undefined;
        return {
          id: row.id, date: formatRequestDate(row.date), requisition: row.requisition ?? "—", department: row.department ?? "—",
          personName: person?.name ?? row.requester ?? "—", personPhotoId: person?.uniStaffId, quantity: row.quantity,
          href: row.requisitionId ? `/requisitions/${row.requisitionId}` : undefined, ariaLabel: row.requisition ?? undefined,
        };
      })} />}
    {audit && <HistoryPager href={href(tab, 1, pageSize)} page={audit.page} pageSize={pageSize} total={audit.total}
      maxPageSize={maxPageSize} ariaLabel={tab === "receipts" ? "หน้ารายการรับเข้า" : "หน้ารายการจ่าย"} />}
  </section>;
}

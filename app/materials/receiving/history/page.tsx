import Link from "next/link";
import { Suspense } from "react";
import { findReceipts, readReceipt } from "@/lib/material-catalog/receiving-history";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { currentFiscalYear } from "@/lib/warehouse-account/fiscal-year";
import { IssuanceShell } from "../../../material-issuance/issuance-shell";
import { displayDate, ReceiptDetails } from "./receipt-details";
import { ReceiptGrid } from "./receipt-grid";
import { ReceiptPopup } from "./receipt-popup";

const path = "/materials/receiving/history";
type Page = PageProps<"/materials/receiving/history">;
function positiveId(value: string | string[] | undefined): number | undefined {
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) return undefined;
  const id = Number(value);
  return id > 0 && id <= 2_147_483_647 ? id : undefined;
}

function historyLink(query: string, year?: string, page = 1, receipt?: number): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (year) params.set("year", year);
  if (page > 1) params.set("page", String(page));
  if (receipt) {
    params.set("receipt", String(receipt));
    params.set("popup", "1");
  }
  return params.size ? `${path}?${params}` : path;
}

async function HistoryContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;
  const { q, year: requestedYear, page, receipt, popup } = await searchParams;
  const year = typeof requestedYear === "string" && /^25\d{2}$/.test(requestedYear) ? requestedYear : undefined;
  const latestYear = Math.max(currentFiscalYear(), Number(year ?? 2500));
  const years = Array.from({ length: latestYear - 2500 + 1 }, (_, index) => latestYear - index);
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const pageNumber = positiveId(page) ?? 1;
  const receiptId = positiveId(receipt);
  let data: Awaited<ReturnType<typeof readReceipt>>;
  let history: Awaited<ReturnType<typeof findReceipts>>;
  try {
    [data, history] = await Promise.all([receiptId ? readReceipt(receiptId) : null, findReceipts(query, pageNumber, year)]);
  } catch {
    return <p className="alert alert-danger" role="alert">โหลดประวัติรับเข้าไม่สำเร็จ กรุณาตรวจสอบการตั้งค่าฐานข้อมูล</p>;
  }

  const closeHref = historyLink(query, year, pageNumber);
  const details = data ? <ReceiptDetails key={receiptId} data={data} /> :
    <p className="alert alert-warning mb-0" role="alert">ไม่พบเอกสารรับเข้า</p>;

  return <div className="d-grid gap-4">
    {receiptId && (popup === "1" ?
      <ReceiptPopup key={receiptId} closeHref={closeHref}>{details}</ReceiptPopup> :
      <>
        <div><Link href={closeHref} className="btn btn-outline-secondary">ปิดรายละเอียด</Link></div>
        {details}
      </>)}
    <section className="x-grid" aria-labelledby="receipt-results">
      <div className="x-grid-head px-3 py-3 flex-column align-items-stretch gap-2">
        <h2 className="h6 mb-0" id="receipt-results">รายการเอกสารรับเข้า</h2>
        <form action={path} method="get" role="search" className="d-flex flex-wrap align-items-center gap-2">
          <label className="visually-hidden" htmlFor="receipt-search">ค้นหาเลขเอกสาร รหัส หรือหมายเหตุ</label>
          <div className="input-group request-search-field">
            <span className="input-group-text bg-body" aria-hidden="true">
              <svg width="16" height="16" fill="currentColor"><use href="/red-wyvern-ui-kit/icons/free.svg#cil-search" /></svg>
            </span>
            <input className="form-control" name="q" id="receipt-search" key={query} type="search" maxLength={80}
              placeholder="ค้นหาเลขเอกสาร รหัส หรือหมายเหตุ" defaultValue={query} />
          </div>
          <label className="visually-hidden" htmlFor="receipt-year">ปีงบประมาณ (พ.ศ.)</label>
          <select className="form-select w-auto" name="year" id="receipt-year" key={year ?? "all"} defaultValue={year ?? ""}>
            <option value="">ทุกปีงบประมาณ</option>
            {years.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <button type="submit" className="btn btn-outline-secondary">ค้นหา</button>
          {(query || year) && <Link className="btn btn-outline-secondary" href={path}>ล้างการค้นหา</Link>}
        </form>
      </div>
      {!history.rows.length
        ? <p className="p-4 mb-0" role="status">ไม่พบเอกสารรับเข้าที่ตรงกับการค้นหา</p>
        : <ReceiptGrid rows={history.rows.map((row, index) => ({
          order: history.offset + index + 1, number: row.number || `#${row.id}`, year: /^\d{2}$/.test(row.year) ? `25${row.year}` : row.year,
          date: displayDate(row.date), details: row.details ?? "—", href: historyLink(query, year, pageNumber, row.id),
        }))} />}
      {(pageNumber > 1 || history.hasNext) && <nav className="x-listfoot justify-content-end gap-2" aria-label="ประวัติรับเข้า">
        {pageNumber > 1 && <Link className="btn btn-sm btn-outline-secondary" href={historyLink(query, year, pageNumber - 1)}>หน้าก่อน</Link>}
        <span>หน้า {pageNumber}</span>
        {history.hasNext && <Link className="btn btn-sm btn-outline-secondary" href={historyLink(query, year, pageNumber + 1)}>หน้าถัดไป</Link>}
      </nav>}
    </section>
  </div>;
}

export default function ReceivingHistoryPage({ searchParams }: Page) {
  return <Suspense fallback={<p role="status">กำลังโหลดประวัติรับเข้า…</p>}>
    <IssuanceShell active="receiving" title="ประวัติรับเข้า">
      <div className="d-grid gap-3">
        <Link href="/materials/receiving" className="btn btn-sm btn-outline-secondary me-auto">
          กลับไปรับเข้าคลัง
        </Link>
        <HistoryContent searchParams={searchParams} />
      </div>
    </IssuanceShell>
  </Suspense>;
}

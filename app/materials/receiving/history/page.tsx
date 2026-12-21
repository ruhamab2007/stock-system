import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { findReceipts } from "@/lib/material-catalog/receiving-history";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { currentFiscalYear } from "@/lib/warehouse-account/fiscal-year";
import { IssuanceShell } from "../../../material-issuance/issuance-shell";
import { PageSpinner } from "../../../page-spinner";
import { HistoryPager } from "../../../requisitions/history-pager";
import { formatRequestDate } from "../../../requisitions/request-links";
import { ReceiptGrid } from "./receipt-grid";

const path = "/materials/receiving/history";
const defaultPageSize = 8;
const maxPageSize = 100;
type Page = PageProps<"/materials/receiving/history">;
function positiveId(value: string | string[] | undefined): number | undefined {
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) return undefined;
  const id = Number(value);
  return id > 0 && id <= 2_147_483_647 ? id : undefined;
}

function historyLink(query: string, year?: string, page = 1, size = defaultPageSize): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (year) params.set("year", year);
  if (page > 1) params.set("page", String(page));
  if (size !== defaultPageSize) params.set("size", String(size));
  return params.size ? `${path}?${params}` : path;
}

async function HistoryContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;
  const { q, year: requestedYear, page, size, receipt } = await searchParams;
  // Former popup link (?receipt=) now opens the real receipt page.
  const legacyReceipt = positiveId(receipt);
  if (legacyReceipt) redirect(`${path}/${legacyReceipt}`);
  const year = typeof requestedYear === "string" && /^25\d{2}$/.test(requestedYear) ? requestedYear : undefined;
  const latestYear = Math.max(currentFiscalYear(), Number(year ?? 2500));
  const years = Array.from({ length: latestYear - 2500 + 1 }, (_, index) => latestYear - index);
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const requestedSize = positiveId(size) ?? defaultPageSize;
  const pageSize = requestedSize <= maxPageSize ? requestedSize : defaultPageSize;
  let history: Awaited<ReturnType<typeof findReceipts>>;
  try {
    history = await findReceipts(query, positiveId(page) ?? 1, pageSize, year);
  } catch {
    return <p className="alert alert-danger" role="alert">โหลดประวัติรับเข้าไม่สำเร็จ กรุณาตรวจสอบการตั้งค่าฐานข้อมูล</p>;
  }

  return <section className="x-grid" aria-label="รายการเอกสารรับเข้า">
    <div className="x-grid-head px-3 py-3 d-flex flex-wrap gap-2 align-items-start">
      <form action={path} method="get" role="search" className="d-flex flex-wrap align-items-center gap-2 flex-grow-1">
        {pageSize !== defaultPageSize && <input type="hidden" name="size" value={pageSize} />}
        <label className="visually-hidden" htmlFor="receipt-search">ค้นหาเลขเอกสาร รหัส หรือหมายเหตุ</label>
        <div className="input-group request-search-field">
          <span className="input-group-text bg-body" aria-hidden="true">
            <svg width="16" height="16" fill="currentColor"><use href="/red-wyvern-ui-kit/icons/free.svg#cil-search" /></svg>
          </span>
          <input className="form-control" name="q" id="receipt-search" key={query} type="search" maxLength={80}
            placeholder="ค้นหาเลขเอกสาร รหัส หรือหมายเหตุ" defaultValue={query} />
        </div>
        <button type="submit" className="btn btn-outline-secondary">ค้นหา</button>
        <label className="visually-hidden" htmlFor="receipt-year">ปีงบประมาณ (พ.ศ.)</label>
        <select className="form-select w-auto" name="year" id="receipt-year" key={year ?? "all"} defaultValue={year ?? ""}>
          <option value="">ทุกปีงบประมาณ</option>
          {years.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        {(query || year) && <Link className="btn btn-outline-secondary" href={path}>ล้างการค้นหา</Link>}
      </form>
      <Link href="/materials/receiving?view=entry" className="btn btn-primary">+ บันทึกรับเข้า</Link>
    </div>
    <ReceiptGrid rows={history.rows.map((row, index) => ({
      id: row.id, order: history.offset + index + 1, number: row.number || `#${row.id}`,
      year: /^\d{2}$/.test(row.year) ? `25${row.year}` : row.year, date: formatRequestDate(row.date),
      details: row.details ?? "—", href: `${path}/${row.id}`, ariaLabel: row.number || `#${row.id}`,
    }))} />
    <HistoryPager href={historyLink(query, year, 1, pageSize)} page={history.page} pageSize={pageSize}
      total={history.total} maxPageSize={maxPageSize} ariaLabel="หน้าประวัติรับเข้า" />
  </section>;
}

export default function ReceivingHistoryPage({ searchParams }: Page) {
  return <Suspense fallback={<PageSpinner label="กำลังโหลดประวัติรับเข้า" />}>
    <IssuanceShell active="receiving" title="ประวัติรับเข้า">
      <HistoryContent searchParams={searchParams} />
    </IssuanceShell>
  </Suspense>;
}

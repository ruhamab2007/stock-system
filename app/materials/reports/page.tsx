import { Suspense } from "react";
import { readMovementSummary } from "@/lib/material-catalog/movement-reports";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { currentFiscalYear } from "@/lib/warehouse-account/fiscal-year";
import { IssuanceShell } from "../../material-issuance/issuance-shell";
import { MovementGrid } from "./movement-grid";

const path = "/materials/reports";
type Page = PageProps<"/materials/reports">;
const months = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "Asia/Bangkok" });
const bangkokMonth = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", timeZone: "Asia/Bangkok" });
const firstReportYear = 2550;

async function ReportsContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;
  const { year } = await searchParams;
  const lastReportYear = currentFiscalYear();
  const reportYears = Array.from({ length: lastReportYear - firstReportYear + 1 }, (_, index) => lastReportYear - index);
  const requestedYear = typeof year === "string" && /^\d{4}$/.test(year) ? Number(year) : undefined;
  const fiscalYear = requestedYear !== undefined && requestedYear >= firstReportYear && requestedYear <= lastReportYear
    ? requestedYear
    : Math.min(lastReportYear, Math.max(firstReportYear, access.session.fiscalYear));
  let summary: Awaited<ReturnType<typeof readMovementSummary>> | null;
  try {
    summary = await readMovementSummary(fiscalYear, bangkokMonth.format());
  } catch {
    summary = null;
  }
  const rows = (summary?.months ?? []).map(({ key, ...month }) => ({
    date: `เดือน ${months.format(new Date(`${key}-01T00:00:00+07:00`))}`, ...month,
  }));
  return <div className="d-grid gap-4">
    <section className="card"><div className="card-body p-4">
      <form action={path} method="get" className="d-flex flex-wrap gap-2 align-items-center">
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <label htmlFor="report-year">ปีงบประมาณ (พ.ศ.)</label>
          <select className="form-select w-auto" id="report-year" name="year" key={fiscalYear} defaultValue={fiscalYear}>
            {reportYears.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <button className="btn btn-primary ms-auto" type="submit">แสดงรายงาน</button>
      </form>
    </div></section>
    {summary ? <section className="x-grid" aria-labelledby="monthly-balance-heading">
      <div className="x-grid-head material-section-heading justify-content-between">
        <h2 className="h6 mb-0" id="monthly-balance-heading">รายงานวัสดุคงเหลือรายเดือน</h2>
        <span className="text-body-secondary">ปีงบประมาณ {fiscalYear} · หน่วย บาท</span>
      </div>
      {rows.length ? <MovementGrid rows={rows} /> :
        <p className="p-4 mb-0" role="status">ไม่พบรายการในปีงบประมาณนี้</p>}
      {summary.opening === null && <p role="status" className="alert alert-warning mx-3 my-3">
        {summary.duplicateOpening ? "ยอดยกมาซ้ำ จึงคำนวณยอดคงเหลือไม่ได้" : "ยังไม่มียอดยกมา จึงคำนวณยอดคงเหลือไม่ได้"}
      </p>}
      {rows.some(({ received, issued }) => received === null || issued === null) &&
        <p role="status" className="alert alert-warning mx-3 my-3">
          บางรายการรับเข้าหรือจ่ายออกไม่มีข้อมูลราคา ยอดที่คำนวณไม่ได้แสดงเป็น —
        </p>}
    </section> : <p className="alert alert-danger mb-0" role="alert">โหลดรายงานคลังไม่สำเร็จ กรุณาลองใหม่</p>}
  </div>;
}

export default function ReportsPage({ searchParams }: Page) {
  return <Suspense fallback={<p role="status">กำลังโหลดรายงาน…</p>}>
    <IssuanceShell active="balanceReport" title="รายงานวัสดุคงเหลือ"><ReportsContent searchParams={searchParams} /></IssuanceShell>
  </Suspense>;
}

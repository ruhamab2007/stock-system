import Link from "next/link";
import { Suspense } from "react";
import { readStockAlerts } from "@/lib/material-catalog/read-alerts";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { IssuanceShell } from "../../material-issuance/issuance-shell";
import { CatalogGrid } from "../catalog-grid";
import { CatalogNav } from "../catalog-nav";

type Page = PageProps<"/materials/alerts">;

async function StockAlertsContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";
  let alerts: Awaited<ReturnType<typeof readStockAlerts>>;
  try {
    alerts = await readStockAlerts(query);
  } catch {
    return <p className="alert alert-danger" role="alert">โหลดรายการเตือนยอดต่ำไม่สำเร็จ กรุณาลองใหม่</p>;
  }

  return <div className="d-grid gap-4">
    <CatalogNav active="alerts" />
    <section className="card"><div className="card-body p-4">
      <h2 className="h4">วัสดุยอดต่ำกว่าเกณฑ์</h2>
      <p className="text-body-secondary">เทียบยอดคลังกับเกณฑ์เตือน เลือกชื่อวัสดุเพื่อเปิดข้อมูลและแก้เกณฑ์ได้</p>
      <form action="/materials/alerts" method="get" className="d-flex flex-wrap align-items-end gap-2 mb-3">
        <div><label className="form-label" htmlFor="alert-search">ค้นหาด้วยรหัสหรือชื่อวัสดุ</label>
          <input className="form-control" id="alert-search" name="q" maxLength={80} defaultValue={query} /></div>
        <button className="btn btn-primary" type="submit">ค้นหา</button>
        {query && <Link className="btn btn-outline-secondary" href="/materials/alerts">ล้างการค้นหา</Link>}
      </form>
      {alerts.length > 0 ? <>
        <p className="mb-2">พบ {alerts.length.toLocaleString("th-TH")} รายการ</p>
        <CatalogGrid isCategory={false} lowStock rows={alerts.map((row) => ({
          ...row, active: 1, href: `/materials?edit=${row.id}#catalog-form`,
        }))} />
      </> : <p role="status" className="alert alert-info mb-0">ไม่พบวัสดุยอดต่ำกว่าเกณฑ์{query ? "ตามการค้นหา" : ""}</p>}
    </div></section>
  </div>;
}

export default function StockAlertsPage({ searchParams }: Page) {
  return <Suspense fallback={<p role="status">กำลังโหลดรายการเตือนยอดต่ำ…</p>}>
    <IssuanceShell active="materials"><StockAlertsContent searchParams={searchParams} /></IssuanceShell>
  </Suspense>;
}

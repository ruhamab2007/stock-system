import { randomUUID } from "node:crypto";
import Link from "next/link";
import { Suspense } from "react";
import { readReceivingOptions } from "@/lib/material-catalog/stock-receiving";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { IssuanceShell } from "../../material-issuance/issuance-shell";
import { ReceivingAudit } from "./receiving-audit";
import { ReceivingForm } from "./receiving-form";

type Page = PageProps<"/materials/receiving">;

async function ReceivingContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;
  const filters = await searchParams;
  if (filters.view !== "entry") return <ReceivingAudit filters={filters} currentYear={access.session.fiscalYear} />;
  let options: Awaited<ReturnType<typeof readReceivingOptions>>;
  try {
    options = await readReceivingOptions();
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดวัสดุและผู้จำหน่ายไม่สำเร็จ กรุณาลองใหม่</p>;
  }
  const requestId = randomUUID();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format();

  return <div className="d-grid gap-3">
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
      <p className="text-body-secondary mb-0">บันทึกเอกสารรับวัสดุเข้าคลัง ระบบจะสร้างล็อตสต็อกและปรับยอดคงเหลือให้เมื่อบันทึก</p>
      <Link href="/materials/receiving" className="btn btn-outline-secondary">กลับไปตรวจสอบรายการ</Link>
    </div>
    {!options.materials.length || !options.suppliers.length
      ? <p role="status" className="alert alert-info">ต้องมีวัสดุและผู้จำหน่ายที่เปิดใช้งานก่อนบันทึกรับ</p>
      : <ReceivingForm key={requestId} requestId={requestId} today={today}
        fiscalYear={access.session.fiscalYear} {...options} />}
  </div>;
}

export default function ReceivingPage({ searchParams }: Page) {
  return <Suspense fallback={<p role="status">กำลังโหลด…</p>}>
    <IssuanceShell active="receiving"><ReceivingContent searchParams={searchParams} /></IssuanceShell>
  </Suspense>;
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { readWarehouseSession } from "@/lib/warehouse-account/session";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { WarehouseHeader } from "../warehouse-header";

async function AccountContent() {
  const session = await readWarehouseSession();
  if (!session) redirect("/login");
  const access = await readWarehouseAccess();

  return (
    <>
    <WarehouseHeader session={access.status === "allowed" ? access.session : session} />
    <main className="container-xxl py-4">
    <section className="card">
      <div className="card-body p-4">
        <h1 className="h4">{session.name}</h1>
        <p className="mb-3">
          {access.status === "allowed" && (access.session.role === "admin" ? "ผู้ดูแลคลัง · " : "ผู้ใช้ทั่วไป · ")}ปีงบประมาณ {session.fiscalYear}
        </p>
        <div className="d-flex flex-wrap gap-2">
          {access.status === "allowed" && access.session.role === "admin" && <Link href="/material-issuance" className="btn btn-primary">จ่ายวัสดุ</Link>}
          {access.status === "allowed" && access.session.role === "admin" && <Link href="/materials" className="btn btn-outline-primary">ข้อมูลวัสดุ</Link>}
          {access.status === "allowed" && <Link href="/requisitions" className="btn btn-outline-primary">ขอเบิกวัสดุ</Link>}
          {access.status === "allowed" && <Link href="/requisitions" className="btn btn-outline-primary">ติดตามใบขอเบิก</Link>}
        </div>
      </div>
    </section>
    </main>
    </>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<><WarehouseHeader /><p className="container-xxl py-4" role="status">กำลังโหลดบัญชี…</p></>}>
      <AccountContent />
    </Suspense>
  );
}

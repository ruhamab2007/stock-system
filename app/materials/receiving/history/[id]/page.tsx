import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { readReceipt } from "@/lib/material-catalog/receiving-history";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { IssuanceShell } from "../../../../material-issuance/issuance-shell";
import { PageSpinner } from "../../../../page-spinner";
import { ReceiptDetails } from "../receipt-details";

type Page = PageProps<"/materials/receiving/history/[id]">;
const positive = (value: string | string[] | undefined) => {
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) return undefined;
  const id = Number(value);
  return id > 0 && id <= 2_147_483_647 ? id : undefined;
};

async function ReceiptContent({ params, searchParams }: Page) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;
  const id = positive((await params).id);
  if (!id) notFound();
  const lotId = positive((await searchParams).lot);
  let data: Awaited<ReturnType<typeof readReceipt>>;
  try {
    data = await readReceipt(id);
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดเอกสารรับเข้าไม่สำเร็จ กรุณาลองใหม่</p>;
  }
  if (!data) notFound();
  return <div className="d-grid gap-3">
    {lotId && <div><Link href={`/materials/receiving/history/${id}`} className="btn btn-outline-secondary">แสดงทุกล็อตของเอกสาร</Link></div>}
    <ReceiptDetails data={data} lotId={lotId} />
  </div>;
}

export default function ReceiptPage(props: Page) {
  return <Suspense fallback={<PageSpinner label="กำลังเปิดเอกสารรับเข้า" />}>
    <IssuanceShell active="receiving" title="รายละเอียดเอกสารรับเข้า">
      <Suspense fallback={<PageSpinner label="กำลังเปิดเอกสารรับเข้า" />}>
        <ReceiptContent {...props} />
      </Suspense>
    </IssuanceShell>
  </Suspense>;
}

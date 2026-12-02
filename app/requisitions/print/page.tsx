import Decimal from "decimal.js";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { readPrintDocument } from "@/lib/requisitions/print-document";
import { statusLabels } from "@/lib/requisitions/status";
import { WarehouseHeader } from "../../warehouse-header";
import { PrintButton } from "./print-button";
import "./document.css";

type Page = PageProps<"/requisitions/print">;
const qty = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 8 });
const money = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" });
type PrintRow = { label: string; unit: string | null; quantity: number; note?: string; price?: number; value?: number };

function thaiDate(value: string) {
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00+07:00`);
  return Number.isFinite(parsed.getTime()) ? date.format(parsed) : "—";
}

async function PrintableContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status === "signed-out") redirect("/login");
  if (access.status !== "allowed") return <p className="alert alert-warning" role="alert">คุณไม่มีสิทธิ์พิมพ์เอกสารนี้</p>;
  const { id, kind } = await searchParams;
  const requestId = typeof id === "string" && /^\d{1,10}$/.test(id) ? Number(id) : 0;
  const issue = kind === "issue";
  let data: Awaited<ReturnType<typeof readPrintDocument>> = null;
  try {
    if (requestId > 0 && requestId <= 2_147_483_647) data = await readPrintDocument(requestId, access.session, issue);
  } catch {
    return <p className="alert alert-danger" role="alert">โหลดเอกสารไม่สำเร็จ กรุณาลองใหม่</p>;
  }
  if (!data) return <p className="alert alert-warning" role="alert">ไม่พบเอกสารที่คุณมีสิทธิ์พิมพ์</p>;
  const { header, name, lines, issued } = data;
  const title = issue ? "ใบจ่ายวัสดุ" : "ใบขอเบิกวัสดุ";
  const rows: PrintRow[] = issue ? issued.map((line) => ({
    label: line.name ?? `วัสดุ #${line.materialId}`, unit: line.unit, quantity: line.quantity,
    price: line.price, value: line.value,
    note: `ล็อต ${line.lotId} · ${thaiDate(line.date)} · ผู้รับ ${line.recipient || "—"}`,
  })) : lines.map((line) => ({ label: line.name ?? `วัสดุ #${line.id}`, unit: line.unit, quantity: line.quantity }));
  const pageSize = issue ? 10 : 14;
  const sheets = Array.from({ length: Math.max(1, Math.ceil(rows.length / pageSize)) }, (_, index) =>
    rows.slice(index * pageSize, (index + 1) * pageSize));
  const total = issued.reduce((sum, row) => sum.plus(row.value), new Decimal(0));

  return <>
    <div className={`d-flex flex-wrap justify-content-between gap-2 my-3 stock-print-controls`}>
      <Link className="btn btn-outline-secondary" href={`/requisitions?id=${header.id}`}>กลับไปดูใบขอเบิก</Link>
      <PrintButton />
    </div>
    {sheets.map((sheet, page) => <article className="stock-print-sheet" key={page} aria-label={`เอกสารหน้า ${page + 1}`}>
      <header className="text-center mb-3">
        <p className="mb-1">คณะวิศวกรรมศาสตร์ มหาวิทยาลัยสงขลานครินทร์</p>
        {page === 0 ? <h1 className="h4 mb-1">{title}</h1> : <h2 className="h5 mb-1">{title} (ต่อ)</h2>}
        <p className="mb-0">เลขที่ {header.number}/{header.year}</p>
      </header>
      {page === 0 && <dl className="row mb-3">
        <dt className="col-4">วันที่ขอเบิก</dt><dd className="col-8">{thaiDate(header.date)}</dd>
        <dt className="col-4">ผู้ขอเบิก</dt><dd className="col-8">{name || "—"}</dd>
        <dt className="col-4">หน่วยงานย่อย</dt><dd className="col-8">{header.department ?? "—"}</dd>
        <dt className="col-4">เรื่อง</dt><dd className="col-8">{header.subject || "—"}</dd>
        <dt className="col-4">หมายเหตุ</dt><dd className="col-8">{header.remarks || "—"}</dd>
        {!issue && <><dt className="col-4">สถานะ</dt><dd className="col-8">{statusLabels[header.status]}</dd></>}
      </dl>}
      <div className={`stock-print-line ${issue ? "stock-print-issue-line" : ""} border-top fw-semibold`}>
        <span>ลำดับ</span><span>รายการวัสดุ</span><span>{issue ? "จำนวนจ่าย" : "จำนวนที่ขอ"}</span>
        {issue && <><span>ราคา/หน่วย</span><span>มูลค่า (บาท)</span></>}
      </div>
      {!sheet.length && <p className="my-2">ไม่มีรายการวัสดุ</p>}
      <ol className="list-unstyled mb-0">
        {sheet.map((line, index) => <li className={`stock-print-line ${issue ? "stock-print-issue-line" : ""}`} key={index}>
          <span>{page * pageSize + index + 1}</span>
          <span>{line.label} {line.unit && <small>({line.unit})</small>}
            {"note" in line && <small className="d-block">{line.note}</small>}</span>
          <span>{qty.format(line.quantity)}</span>
          {"price" in line && <><span>{money.format(line.price ?? 0)}</span><span>{money.format(line.value ?? 0)}</span></>}
        </li>)}
      </ol>
      {page === sheets.length - 1 && <div className="stock-print-signatures">
        {issue && <p className="text-end mt-2 fw-semibold">มูลค่าจ่ายรวม {money.format(total.toNumber())} บาท</p>}
        <div className="d-flex flex-wrap justify-content-around gap-3 mt-4">
          <p className="mb-0">ลงชื่อ ____________________ {issue ? "ผู้มารับของ" : "ผู้ขอเบิก"}</p>
          <p className="mb-0">ลงชื่อ ____________________ {issue ? "ผู้จ่ายวัสดุ" : "ผู้อนุมัติ"}</p>
        </div>
      </div>}
      <footer className="text-center mt-3">หน้า {page + 1} / {sheets.length}</footer>
    </article>)}
  </>;
}

export default function PrintPage({ searchParams }: Page) {
  return <><WarehouseHeader /><main className={`container-fluid stock-print-paper`}>
    <Suspense fallback={<p role="status">กำลังโหลดเอกสาร…</p>}>
      <PrintableContent searchParams={searchParams} />
    </Suspense>
  </main></>;
}

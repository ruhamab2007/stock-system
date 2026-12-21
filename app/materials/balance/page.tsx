import Link from "next/link";
import { Suspense } from "react";
import { readFiscalBalance, readLotBalances, readMaterialBalances } from "@/lib/material-catalog/read-balance";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { IssuanceShell } from "../../material-issuance/issuance-shell";
import { CatalogNav } from "../catalog-nav";
import { BalanceGrid } from "./balance-grid";
import { OpeningBalanceContent } from "./opening-balance";

const path = "/materials/balance";
type Page = PageProps<"/materials/balance">;
const money = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function normalizedDifference(value: number) {
  return Math.abs(value) <= 0.000001 ? 0 : value;
}

async function BalanceContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;
  const { view, year, q, material, edit } = await searchParams;
  if (view === "opening") {
    return <OpeningBalanceContent year={year} edit={edit} currentYear={access.session.fiscalYear} />;
  }
  const fiscalYear = typeof year === "string" && /^25\d{2}$/.test(year) ? Number(year) : access.session.fiscalYear;
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const id = typeof material === "string" && /^\d{1,10}$/.test(material) && Number(material) <= 2_147_483_647
    ? Number(material) : 0;
  let balances: Awaited<ReturnType<typeof readMaterialBalances>>;
  let lots: Awaited<ReturnType<typeof readLotBalances>>;
  let fiscal: Awaited<ReturnType<typeof readFiscalBalance>>;
  try {
    [balances, lots, fiscal] = await Promise.all([
      readMaterialBalances(query),
      id ? readLotBalances(id) : [],
      readFiscalBalance(fiscalYear),
    ]);
  } catch {
    return <p className="alert alert-danger" role="alert">โหลดยอดคงเหลือไม่สำเร็จ กรุณาลองใหม่</p>;
  }

  const selected = balances.find((row) => row.id === id);
  const queryString = new URLSearchParams({ year: String(fiscalYear), q: query });
  const listHref = `${path}?${queryString}`;
  const totals = [
    ["ยอดยกมาจากปีก่อน", fiscal.opening],
    ["รับเข้าตามวันที่รับ", fiscal.received],
    ["จ่ายออกตามวันที่จ่าย", fiscal.issued],
    ["มูลค่าคงเหลือตามปี", fiscal.closing],
  ] as const;

  return <div className="d-grid gap-4">
    <CatalogNav active="balance" />
    <section className="card" id="opening-balance"><div className="card-body p-4">
      <h2 className="h5">มูลค่าวัสดุตามปีงบประมาณ (บาท)</h2>
      <form action={path} method="get" className="d-flex flex-wrap align-items-end gap-2 mb-3">
        {query && <input type="hidden" name="q" value={query} />}
        <div><label className="form-label" htmlFor="balance-year">ปีงบประมาณ (พ.ศ.)</label>
          <input className="form-control" id="balance-year" name="year" type="number" min="2500" max="2599" defaultValue={fiscalYear} required />
        </div>
        <button className="btn btn-primary" type="submit">แสดงยอดรายปี</button>
      </form>
      <dl className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3 mb-0">
        {totals.map(([label, total]) => <div className="col" key={label}><dt>{label}</dt>
          <dd className="mb-0 fs-5">{total === null ? "—" : money.format(total)}</dd></div>)}
      </dl>
      {fiscal.opening === null && <p className="alert alert-warning mt-3 mb-0" role="status">
        {fiscal.duplicateOpening ? "พบยอดยกมามากกว่าหนึ่งรายการ จึงยังคำนวณมูลค่าคงเหลือไม่ได้" :
          "ยังไม่มียอดยกมาสำหรับปีนี้ จึงยังคำนวณมูลค่าคงเหลือไม่ได้"}
      </p>}
    </div></section>
    {selected && <section className="card"><div className="card-body p-4">
      <div className="d-flex justify-content-between gap-2">
        <h2 className="h5">ยอดรายล็อต · {selected.name}</h2>
        <Link href={listHref} className="btn btn-sm btn-outline-secondary">ปิดรายละเอียด</Link>
      </div>
      {lots.length ? <BalanceGrid byLot rows={lots.map(({ id, receivedOn, remaining, received, issued, price }) => ({
        id, name: receivedOn?.slice(0, 10) ?? "", received, issued, remaining, price,
        difference: normalizedDifference(remaining - (received - issued)),
      }))} /> : <p role="status" className="mb-0">ไม่พบล็อตของวัสดุนี้</p>}
    </div></section>}
    <section className="card"><div className="card-body p-4">
      <h2 className="h5">จำนวนคงเหลือปัจจุบัน</h2>
      <p className="text-body-secondary">ส่วนต่างยอดล็อตคือยอดวัสดุลบผลรวมยอดคงเหลือรายล็อต เลือกชื่อวัสดุเพื่อเทียบยอดรายล็อตกับประวัติรับและจ่าย</p>
      <form action={path} method="get" className="d-flex flex-wrap align-items-end gap-2 mb-3">
        <input name="year" type="hidden" value={fiscalYear} />
        <div><label className="form-label" htmlFor="balance-search">ค้นหาวัสดุด้วยชื่อหรือรหัส</label>
          <input className="form-control" id="balance-search" name="q" maxLength={80} defaultValue={query} />
        </div>
        <button className="btn btn-outline-primary" type="submit">ค้นหา</button>
      </form>
      {balances.length ? <BalanceGrid rows={balances.map(({ id, name, unit, stock, lots, received, issued }) => ({
        id, name, href: `${listHref}&material=${id}`, unit: unit ?? "—", stock, lots, received, issued,
        difference: normalizedDifference(stock - lots),
      }))} /> : <p role="status" className="mb-0">ไม่พบวัสดุที่ตรงกับการค้นหา</p>}
    </div></section>
  </div>;
}

async function BalanceShell({ searchParams }: Pick<Page, "searchParams">) {
  // The opening view renders its own title row (title + year filter); the stock view keeps the shell title.
  const { view } = await searchParams;
  return <IssuanceShell active="opening" hideTitle={view === "opening"}><BalanceContent searchParams={searchParams} /></IssuanceShell>;
}

export default function BalancePage({ searchParams }: Page) {
  return <Suspense fallback={<p role="status">กำลังโหลดยอดคงเหลือ…</p>}>
    <BalanceShell searchParams={searchParams} />
  </Suspense>;
}

import Link from "next/link";
import { Suspense } from "react";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import {
  listDepartments, listStockParties, readSubdepartment, readSupplier, supplierFields,
  type Department, type PartySummary, type Subdepartment, type Supplier,
} from "@/lib/material-catalog/stock-parties";
import { IssuanceShell } from "../../material-issuance/issuance-shell";
import { PartyList } from "./party-list";

const path = "/materials/partners";
type Page = PageProps<"/materials/partners">;

async function CompaniesContent({ query, selected, editId, creating }: {
  query: string;
  selected: string | string[] | undefined;
  editId?: number;
  creating: boolean;
}) {
  let entries: PartySummary[];
  let supplier: Supplier | undefined;
  let matches: PartySummary[] | undefined;
  try {
    [entries, supplier, matches] = await Promise.all([
      listStockParties("supplier", ""),
      editId ? readSupplier(editId) : undefined,
      query ? listStockParties("supplier", query) : undefined,
    ]);
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดข้อมูลบริษัทไม่สำเร็จ กรุณาลองใหม่</p>;
  }

  const company = entries.find(({ id }) => String(id) === selected);
  const params = new URLSearchParams();
  if (company) params.set("company", String(company.id));
  if (query) params.set("q", query);
  const list = params.size ? `${path}?${params}` : path;
  const rows = (matches ?? entries).filter(({ id }) => !company || id === company.id);
  const initiallyCreating = creating && editId === undefined;

  return <div className="d-grid gap-3">
    <form key={list} method="get" action={path} className="card card-body material-search">
      <div className="d-flex flex-wrap align-items-center justify-content-center gap-2">
        <label htmlFor="company-search">ชื่อบริษัท</label>
        <select id="company-search" name="company" defaultValue={company?.id ?? ""} className="form-select form-select-sm w-auto">
          <option value="">ทุกบริษัท</option>
          {entries.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        <button type="submit" className="btn btn-sm btn-outline-primary">ค้นหา</button>
        {(company || query) && <Link href={path} className="btn btn-sm btn-outline-secondary">ล้างการค้นหา</Link>}
      </div>
    </form>
    {editId !== undefined && !supplier && <p role="alert" className="alert alert-warning mb-0">ไม่พบบริษัทที่ต้องการแก้ไข</p>}
    <PartyList key={`${list}|${editId ?? ""}|${initiallyCreating}`}
      kind="supplier" rows={rows} fields={supplierFields} initialEntry={supplier ? { ...supplier } : undefined}
      initiallyCreating={initiallyCreating} legacyCloseHref={initiallyCreating || supplier ? list : undefined} />
  </div>;
}

async function PartnersContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;

  const { view, q, edit, create, company, subdepartment: selected } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const editId = typeof edit === "string" && /^\d{1,10}$/.test(edit) ? Number(edit) : undefined;
  if (view !== "subdepartments") {
    return <CompaniesContent query={query} editId={editId} selected={company} creating={create === "1"} />;
  }

  const params = new URLSearchParams({ view: "subdepartments" });
  let entries: PartySummary[];
  let matches: PartySummary[] | undefined;
  let subdepartment: Subdepartment | undefined;
  let departments: Department[];
  try {
    [entries, matches, subdepartment, departments] = await Promise.all([
      listStockParties("subdepartment", ""),
      query ? listStockParties("subdepartment", query) : undefined,
      editId ? readSubdepartment(editId) : undefined,
      listDepartments(),
    ]);
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดข้อมูลไม่สำเร็จ กรุณาตรวจการเชื่อมต่อและการอัปเดตฐานข้อมูล</p>;
  }

  const filtered = entries.find(({ id }) => String(id) === selected);
  if (filtered) params.set("subdepartment", String(filtered.id));
  if (query) params.set("q", query);
  const list = `${path}?${params}`;
  const rows = (matches ?? entries).filter(({ id }) => !filtered || filtered.id === id);

  return <div className="d-grid gap-3">
    <form key={list} method="get" action={path} className="card card-body material-search">
      <input type="hidden" name="view" value="subdepartments" />
      <div className="d-flex flex-wrap align-items-center justify-content-center gap-2">
        <label htmlFor="subdepartment-search">ชื่อหน่วยงานย่อย</label>
        <select id="subdepartment-search" name="subdepartment" defaultValue={filtered?.id ?? ""}
          className="form-select form-select-sm w-auto">
          <option value="">ทุกหน่วยงานย่อย</option>
          {entries.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        <button type="submit" className="btn btn-sm btn-outline-primary">ค้นหา</button>
        {(filtered || query) && <Link href={`${path}?view=subdepartments`}
          className="btn btn-sm btn-outline-secondary">ล้างการค้นหา</Link>}
      </div>
    </form>
    {editId !== undefined && !subdepartment && <p role="alert" className="alert alert-warning mb-0">ไม่พบรายการที่ต้องการแก้ไข</p>}
    <PartyList key={`${list}|${editId ?? ""}`} kind="subdepartment" rows={rows}
      departments={departments} initialEntry={subdepartment ? { ...subdepartment } : undefined}
      initiallyCreating={false} legacyCloseHref={subdepartment ? list : undefined} />
  </div>;
}

async function PartnersScreen({ searchParams }: Pick<Page, "searchParams">) {
  const { view } = await searchParams;
  return <IssuanceShell active={view === "subdepartments" ? "subdepartments" : "companies"}>
    <PartnersContent searchParams={searchParams} />
  </IssuanceShell>;
}

export default function PartnersPage({ searchParams }: Page) {
  return <Suspense fallback={<p role="status">กำลังโหลด…</p>}>
    <PartnersScreen searchParams={searchParams} />
  </Suspense>;
}

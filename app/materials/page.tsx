import Link from "next/link";
import { Suspense } from "react";
import { readCatalog, type Category } from "@/lib/material-catalog/catalog";
import { readRequestMaterials } from "@/lib/requisitions/read-requests";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { IssuanceShell } from "../material-issuance/issuance-shell";
import { CatalogForm } from "./catalog-form";
import { CatalogGrid } from "./catalog-grid";

type MaterialsPageProps = PageProps<"/materials">;

function CatalogSearch({ query }: { query: string }) {
  return <form method="get" action="/materials" className="d-flex flex-wrap align-items-end justify-content-end gap-2">
    <div>
      <label className="visually-hidden" htmlFor="catalog-search">ค้นหาด้วยรหัสหรือชื่อ</label>
      <input className="form-control" id="catalog-search" name="q" maxLength={80} defaultValue={query}
        placeholder="ค้นหาด้วยรหัสหรือชื่อ" />
    </div>
    <button className="btn btn-outline-primary" type="submit">ค้นหา</button>
    {query && <Link href="/materials" className="btn btn-outline-secondary">ล้างการค้นหา</Link>}
  </form>;
}

function filterEntries<T extends { id: number; name: string }>(entries: T[], query: string) {
  const match = query.toLocaleLowerCase("th-TH");
  return entries.filter((entry) => entry.name.toLocaleLowerCase("th-TH").includes(match) ||
    String(entry.id).includes(match));
}

function MaterialSearch({ categories, category, query }: {
  categories: Category[];
  category?: number;
  query: string;
}) {
  return <form action="/materials" method="get" className="card card-body material-search">
    <div className="d-flex flex-wrap align-items-center justify-content-end gap-2">
      <label htmlFor="material-category">ประเภท</label>
      <select id="material-category" name="category" className="form-select form-select-sm w-auto"
        defaultValue={category ?? ""}>
        <option value="">ทุกประเภท</option>
        {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
      <label htmlFor="material-query">ชื่อหรือรหัสวัสดุ</label>
      <input id="material-query" name="q" className="form-control form-control-sm w-auto"
        maxLength={80} defaultValue={query} />
      <button type="submit" className="btn btn-sm btn-outline-primary">ค้นหา</button>
      {(category !== undefined || query) && <Link href="/materials" className="btn btn-sm btn-outline-secondary">ล้างการค้นหา</Link>}
    </div>
  </form>;
}

async function RequestableMaterials({ departmentId, query }: { departmentId: string; query: string }) {
  const materials = await readRequestMaterials(departmentId).catch(() => undefined);
  if (!materials) return <p role="alert" className="alert alert-danger">โหลดรายการวัสดุไม่สำเร็จ กรุณาลองใหม่</p>;

  const rows = filterEntries(materials, query);
  return <div className="d-grid gap-3">
    <CatalogSearch query={query} />
    {rows.length ? <CatalogGrid rows={rows} isCategory={false} requestable /> :
      <p role="status" className="alert alert-info mb-0">ไม่พบรายการวัสดุ</p>}
  </div>;
}

async function MaterialsContent({ searchParams }: Pick<MaterialsPageProps, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed") return null;

  const { view, q, edit, create, category: categoryParam } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";
  if (access.session.role !== "admin") {
    return <RequestableMaterials departmentId={access.session.departmentId} query={query} />;
  }

  const isCategory = view === "categories";
  const mode = isCategory ? "categories" : "materials";
  const params = new URLSearchParams({ view: mode });
  if (query) params.set("q", query);
  const editId = typeof edit === "string" && /^\d{1,10}$/.test(edit) ? Number(edit) : undefined;
  let catalog: Awaited<ReturnType<typeof readCatalog>>;
  try {
    catalog = await readCatalog();
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดข้อมูลวัสดุไม่สำเร็จ กรุณาตรวจการเชื่อมต่อและการอัปเดตฐานข้อมูล</p>;
  }

  const categoryFilter = catalog.categories.find(({ id }) => String(id) === categoryParam)?.id;
  if (categoryFilter !== undefined) params.set("category", String(categoryFilter));
  const listHref = `/materials?${params}`;

  if (!isCategory) {
    const material = catalog.materials.find(({ id }) => id === editId);
    const rows = filterEntries(catalog.materials, query)
      .filter(({ typeId }) => categoryFilter === undefined || typeId === categoryFilter)
      .map((entry) => ({ ...entry, href: `${listHref}&edit=${entry.id}` }));

    return <div className="d-grid gap-3">
      <MaterialSearch key={listHref} categories={catalog.categories} category={categoryFilter} query={query} />
      {editId !== undefined && !material && <p role="alert" className="alert alert-warning mb-0">ไม่พบวัสดุที่ต้องการแก้ไข</p>}
      {((create === "1" && editId === undefined) || material) &&
        <CatalogForm key={material?.id ?? "new"} kind="material" entry={material}
          categories={catalog.categories} cancelHref={listHref} />}
      <section className="x-grid" aria-labelledby="catalog-list-heading">
        <div className="x-grid-head material-section-heading flex-wrap gap-2">
          <h2 id="catalog-list-heading" className="h6 mb-0">ข้อมูลวัสดุ</h2>
          <Link href={`${listHref}&create=1`} scroll={false} className="btn btn-sm btn-primary ms-auto">
            เพิ่มวัสดุ
          </Link>
        </div>
        <CatalogGrid rows={rows} isCategory={false} management />
      </section>
    </div>;
  }

  const rows = filterEntries(catalog.categories, query)
    .filter(({ id }) => categoryFilter === undefined || id === categoryFilter)
    .map((entry) => ({ ...entry, href: `${listHref}&edit=${entry.id}` }));
  const entry = catalog.categories.find(({ id }) => id === editId);

  return <section className="x-page" aria-labelledby="catalog-list-heading">
    <header className="x-page-head">
      <div className="x-page-title">
        <h1 id="catalog-list-heading">ประเภทวัสดุ</h1>
        <p className="x-page-sub">
          แสดงประเภทวัสดุทั้งหมดในคลัง ใช้จัดกลุ่มวัสดุเมื่อเพิ่มรายการวัสดุ รับเข้า และออกรายงาน
          โปรดตรวจสอบชื่อและสถานะการใช้งานให้ถูกต้อง
        </p>
      </div>
    </header>
    <div className="x-page-body d-grid gap-3">
      {editId !== undefined && !entry && <p role="alert" className="alert alert-warning mb-0">ไม่พบประเภทวัสดุที่ต้องการแก้ไข</p>}
      {((create === "1" && editId === undefined) || entry) &&
        <CatalogForm key={`category-${entry?.id ?? "new"}`} kind="category" entry={entry} cancelHref={listHref} />}
      <div className="d-flex flex-wrap align-items-center gap-2">
        <Link href={`${listHref}&create=1`} scroll={false} className="btn btn-primary">เพิ่มประเภทวัสดุ</Link>
        <form key={listHref} action="/materials" method="get" role="search" className="x-toolbar ms-auto">
          <input type="hidden" name="view" value="categories" />
          <label className="visually-hidden" htmlFor="category-search">ค้นหาประเภทวัสดุ</label>
          <div className="x-search">
            <svg className="icon icon-sm" aria-hidden="true" fill="currentColor">
              <use href="/red-wyvern-ui-kit/icons/free.svg#cil-search" />
            </svg>
            <input id="category-search" name="q" type="search" className="form-control" maxLength={80}
              defaultValue={query} placeholder="ค้นหาประเภทวัสดุ" />
          </div>
          {(categoryFilter !== undefined || query) && <Link href="/materials?view=categories"
            className="btn btn-outline-secondary">ล้างการค้นหา</Link>}
        </form>
      </div>
      <div className="x-grid mb-0">
        <CatalogGrid rows={rows} isCategory management rowHeight={52} />
      </div>
    </div>
  </section>;
}

async function MaterialsScreen({ searchParams }: Pick<MaterialsPageProps, "searchParams">) {
  const [{ view }, access] = await Promise.all([searchParams, readWarehouseAccess()]);
  const showCategories = view === "categories" && access.status === "allowed" && access.session.role === "admin";
  return <IssuanceShell active={showCategories ? "categories" : "materials"} allowMaterialList hideTitle={showCategories}>
      <MaterialsContent searchParams={searchParams} />
  </IssuanceShell>;
}

export default function MaterialsPage({ searchParams }: MaterialsPageProps) {
  return <Suspense fallback={<p role="status">กำลังโหลดข้อมูลวัสดุ…</p>}>
    <MaterialsScreen searchParams={searchParams} />
  </Suspense>;
}

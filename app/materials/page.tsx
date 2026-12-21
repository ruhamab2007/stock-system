import Link from "next/link";
import { Suspense } from "react";
import { readCatalog, type Category } from "@/lib/material-catalog/catalog";
import { readRequestMaterials } from "@/lib/requisitions/read-requests";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { IssuanceShell } from "../material-issuance/issuance-shell";
import { CatalogForm } from "./catalog-form";
import { CatalogGrid } from "./catalog-grid";
import { GridSearch } from "./grid-search";

type MaterialsPageProps = PageProps<"/materials">;

function filterEntries<T extends { id: number; name: string }>(entries: T[], query: string) {
  const match = query.toLocaleLowerCase("th-TH");
  return entries.filter((entry) => entry.name.toLocaleLowerCase("th-TH").includes(match) ||
    String(entry.id).includes(match));
}

function CategorySelect({ categories, category }: { categories: Category[]; category?: number }) {
  return <>
    <label className="visually-hidden" htmlFor="material-category">ประเภทวัสดุ</label>
    <select id="material-category" name="category" className="form-select w-auto mw-100" defaultValue={category ?? ""}>
      <option value="">ทุกประเภท</option>
      {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </select>
  </>;
}

async function RequestableMaterials({ departmentId, query }: { departmentId: string; query: string }) {
  const materials = await readRequestMaterials(departmentId).catch(() => undefined);
  if (!materials) return <p role="alert" className="alert alert-danger">โหลดรายการวัสดุไม่สำเร็จ กรุณาลองใหม่</p>;

  const rows = filterEntries(materials, query);
  return <section className="x-grid" aria-label="รายการวัสดุ">
    <GridSearch action="/materials" id="catalog-search" label="ค้นหาด้วยรหัสหรือชื่อ" placeholder="ค้นหาด้วยรหัสหรือชื่อวัสดุ"
      query={query} clearHref={query ? "/materials" : undefined} />
    <CatalogGrid rows={rows} isCategory={false} requestable bare emptyMessage="ไม่พบรายการวัสดุ" />
  </section>;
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
      {editId !== undefined && !material && <p role="alert" className="alert alert-warning mb-0">ไม่พบวัสดุที่ต้องการแก้ไข</p>}
      {((create === "1" && editId === undefined) || material) &&
        <CatalogForm key={material?.id ?? "new"} kind="material" entry={material}
          categories={catalog.categories} cancelHref={listHref} />}
      <section className="x-grid" aria-label="ข้อมูลวัสดุ">
        <GridSearch key={listHref} action="/materials" id="material-query" label="ชื่อหรือรหัสวัสดุ" placeholder="ค้นหาด้วยรหัสหรือชื่อวัสดุ"
          query={query} clearHref={categoryFilter !== undefined || query ? "/materials" : undefined}
          filters={<CategorySelect categories={catalog.categories} category={categoryFilter} />}>
          <Link href={`${listHref}&create=1`} scroll={false} className="btn btn-primary">+ เพิ่มวัสดุ</Link>
        </GridSearch>
        <CatalogGrid rows={rows} isCategory={false} management bare emptyMessage="ไม่พบรายการวัสดุ" />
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
      <section className="x-grid" aria-label="ประเภทวัสดุ">
        <GridSearch key={listHref} action="/materials" hidden={{ view: "categories" }} id="category-search"
          label="ค้นหาประเภทวัสดุ" placeholder="ค้นหาประเภทวัสดุ" query={query}
          clearHref={categoryFilter !== undefined || query ? "/materials?view=categories" : undefined}>
          <Link href={`${listHref}&create=1`} scroll={false} className="btn btn-primary">+ เพิ่มประเภทวัสดุ</Link>
        </GridSearch>
        <CatalogGrid rows={rows} isCategory management bare emptyMessage="ไม่พบประเภทวัสดุ" />
      </section>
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

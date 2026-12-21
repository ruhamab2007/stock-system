import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { summarizeMaterials } from "@/lib/requisitions/material-summary";
import { groups, parseRequestGroup, requestGroupKeys } from "@/lib/requisitions/status";
import { readStaffPeople } from "@/lib/material-issuance/staff-people";
import { listRequestHistory } from "@/lib/requisitions/track-requests";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { IssuanceShell } from "../material-issuance/issuance-shell";
import { PageSpinner } from "../page-spinner";
import { HistoryPager } from "./history-pager";
import { PendingBoundary } from "./pending-boundary";
import { RequestFilters } from "./request-filters";
import { defaultPageSize, formatRequestDate, listPath as path, maxPageSize, pageHref, positiveId, requestHref } from "./request-links";
import { TrackingGrid } from "./tracking/tracking-grid";

type Page = PageProps<"/requisitions">;

async function RequestsContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed") return null;
  const params = await searchParams;
  // Former popup links (?id= / ?edit= / ?new=1) now open real pages.
  const legacyId = positiveId(params.id);
  const legacyEdit = positiveId(params.edit);
  if (legacyEdit) redirect(`${path}/${legacyEdit}/edit`);
  if (legacyId) redirect(`${path}/${legacyId}`);
  if (params.new === "1") redirect(`${path}/new`);
  const isAdmin = access.session.role === "admin";
  const history = isAdmin && (params.history === "personal" || params.history === "department") ? params.history : "visible";
  // `group=done` is the closed tab; no group (or legacy `new` / `working`) is the open tab.
  const group = parseRequestGroup(params.group);
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 150) : "";
  const year = typeof params.year === "string" && /^25\d{2}$/.test(params.year) ? params.year : undefined;
  const material = isAdmin ? positiveId(params.material) : undefined;
  const activeFilterCount = Number(history !== "visible") + Number(material !== undefined) + Number(isAdmin && Boolean(year));
  const requestedPage = positiveId(params.page) ?? 1;
  const requestedSize = positiveId(params.size) ?? defaultPageSize;
  const pageSize = requestedSize <= maxPageSize ? requestedSize : defaultPageSize;
  let listing: Awaited<ReturnType<typeof listRequestHistory>>;
  try {
    listing = await listRequestHistory(access.session, history, query, requestedPage, pageSize,
      group, year, material);
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดรายการใบขอเบิกไม่สำเร็จ กรุณาลองใหม่</p>;
  }

  const { page, total, totals, years, issuedMaterials } = listing;
  const currentHref = requestHref(history, group, query, page, pageSize, year, material);
  const yearField = <>
    <label className={isAdmin ? "form-label mb-1" : "visually-hidden"} htmlFor="request-fiscal-year">ปีงบประมาณ</label>
    <select key={year ?? "all-years"} id="request-fiscal-year" name="year"
      defaultValue={year ?? ""} className={isAdmin ? "form-select" : "form-select w-auto mw-100"}>
      <option value="">ทุกปีงบประมาณ</option>
      {year && !years.includes(year) && <option value={year}>พ.ศ. {year}</option>}
      {years.map((option) => <option key={option} value={option}>พ.ศ. {option}</option>)}
    </select>
  </>;
  const people = isAdmin ? await readStaffPeople(listing.rows.map((row) => row.requester)) : new Map();
  const rows = listing.rows.map((row) => {
    const href = pageHref(`${path}/${row.id}`, currentHref);
    const person = people.get(row.requester);
    const { text, more, full } = summarizeMaterials(row.materials);
    return {
      id: row.id, reference: `${row.number}/${row.year}`, href,
      date: formatRequestDate(row.date), materials: text, materialsMore: more, materialsFull: full, department: row.department,
      requester: person?.name ?? row.requester, requesterPhotoId: person?.uniStaffId, status: row.status,
    };
  });

  return <div className="d-grid gap-3">
    <section className="x-grid tracking-section" aria-label="รายการใบขอเบิก">
      <nav className="d-flex flex-wrap gap-2 px-3 py-3 border-bottom" aria-label="สถานะใบขอเบิก">
        {requestGroupKeys.map((tab) => {
          const active = tab === group;
          return <Link key={tab} href={requestHref(history, tab, query, 1, pageSize, year, material)}
            className={`request-tab badge rounded-pill d-inline-flex align-items-center gap-2 text-decoration-none ${active ? "text-bg-primary" : "border border-primary text-primary bg-body"}`}
            aria-current={active ? "page" : undefined}>
            {groups[tab].label}
            <span className={`badge rounded-pill ${active ? "bg-body text-primary" : "text-bg-primary"}`}>
              {totals[tab].toLocaleString("th-TH")}
            </span>
          </Link>;
        })}
      </nav>
      <div className="x-grid-head px-3 py-3 d-flex flex-wrap gap-2 align-items-start">
        <form className="d-flex flex-wrap align-items-center gap-2 flex-grow-1" action={path} method="get" role="search">
          {group === "done" && <input type="hidden" name="group" value={group} />}
          {pageSize !== defaultPageSize && <input type="hidden" name="size" value={pageSize} />}
          <label className="visually-hidden" htmlFor="request-search">ค้นหาใบขอเบิกด้วยเลขที่หรือชื่อวัสดุ</label>
          <div className="input-group request-search-field">
            <span className="input-group-text bg-body" aria-hidden="true">
              <svg width="16" height="16" fill="currentColor"><use href="/red-wyvern-ui-kit/icons/free.svg#cil-search" /></svg>
            </span>
            <input key={query} className="form-control" id="request-search" name="q" type="search"
              defaultValue={query} maxLength={150} placeholder="ค้นหาเลขที่ใบขอเบิกหรือชื่อวัสดุ" />
          </div>
          <button type="submit" className="btn btn-outline-secondary">ค้นหา</button>
          {isAdmin ? <RequestFilters activeCount={activeFilterCount}>
              <div>
                <label className="form-label mb-1" htmlFor="request-scope">ขอบเขตใบขอเบิก</label>
                <select key={history} id="request-scope" name="history" defaultValue={history} className="form-select">
                  <option value="visible">ทุกหน่วยงาน</option>
                  <option value="department">ของหน่วยงาน</option>
                  <option value="personal">ของฉัน</option>
                </select>
              </div>
              <div>{yearField}</div>
              <div>
                <label className="form-label mb-1" htmlFor="request-issued-material">วัสดุที่จ่าย</label>
                <select key={material ?? "all-materials"} id="request-issued-material" name="material"
                  defaultValue={material ?? ""} className="form-select">
                  <option value="">ทุกวัสดุ</option>
                  {material && !issuedMaterials.some(({ id }) => id === material) && <option value={material}>วัสดุ #{material}</option>}
                  {issuedMaterials.map(({ id, name }) => <option key={id} value={id}>{name || `วัสดุ #${id}`}</option>)}
                </select>
              </div>
          </RequestFilters> : yearField}
          {(query || year || activeFilterCount > 0) && <Link href={requestHref("visible", group, "", 1, pageSize)} className="btn btn-outline-secondary">ล้างการค้นหา</Link>}
        </form>
        <Link href={pageHref(`${path}/new`, currentHref)} prefetch={false} className="btn btn-primary">+ สร้างใบขอเบิก</Link>
      </div>
      <TrackingGrid rows={rows} showRequester={isAdmin}
        emptyMessage={query || year || material ? "ไม่พบใบขอเบิกที่ตรงกับตัวกรอง" : "ยังไม่มีใบขอเบิก"} />
      <HistoryPager href={requestHref(history, group, query, 1, pageSize, year, material)} page={page} pageSize={pageSize}
        total={total} maxPageSize={maxPageSize} />
    </section>
  </div>;
}

async function RequestsShell({ searchParams }: Pick<Page, "searchParams">) {
  // Admin menu: "ขอเบิกวัสดุ" = own requests (history=personal), "รายการขอเบิกวัสดุ" = every other scope.
  const { history } = await searchParams;
  return <IssuanceShell active={history === "personal" ? "requests" : "requestList"}>
    <PendingBoundary><RequestsContent searchParams={searchParams} /></PendingBoundary>
  </IssuanceShell>;
}

export default function RequisitionPage({ searchParams }: Page) {
  return <Suspense fallback={<PageSpinner label="กำลังโหลดใบขอเบิก" />}>
    <RequestsShell searchParams={searchParams} />
  </Suspense>;
}

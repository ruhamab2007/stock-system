import Link from "next/link";
import { Suspense } from "react";
import { readRequestDraft, readRequestOptions } from "@/lib/requisitions/read-requests";
import { listRequestHistory, readTrackedRequest, type RequestHistoryScope } from "@/lib/requisitions/track-requests";
import { groups, statusLabels } from "@/lib/requisitions/status";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import type { WarehouseSession } from "@/lib/warehouse-account/session";
import { IssuanceShell } from "../material-issuance/issuance-shell";
import { HistoryPager } from "./history-pager";
import { RequestForm } from "./request-form";
import { RequestFilters } from "./request-filters";
import { TrackingGrid } from "./tracking/tracking-grid";
import { TrackingRequestPopup } from "./tracking/tracking-request-popup";
import { StatusForm } from "./tracking/status-form";

const path = "/requisitions";
type Page = PageProps<"/requisitions">;
const popupError = <p role="alert" className="alert alert-danger">เปิดใบขอเบิกไม่สำเร็จ กรุณาลองใหม่</p>;
const groupTabs = { all: "ทั้งหมด", new: "รอดำเนินการ", working: groups.working.label } as const;
const groupKeys = ["all", "new", "working"] as const;
type Group = typeof groupKeys[number];
const defaultPageSize = 8;
const maxPageSize = 100;
const requestDateFormat = new Intl.DateTimeFormat("th-TH", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Bangkok",
});

function formatRequestDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00+07:00`);
  return Number.isNaN(date.getTime()) ? "—" : requestDateFormat.format(date);
}

function positiveId(value: string | string[] | undefined) {
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) return undefined;
  const id = Number(value);
  return id > 0 && id <= 2_147_483_647 ? id : undefined;
}

function requestHref(history: RequestHistoryScope, group: Group, query: string, page: number, pageSize: number, year?: string, material?: number) {
  const params = new URLSearchParams();
  if (history !== "visible") params.set("history", history);
  if (group !== "all") params.set("group", group);
  if (query) params.set("q", query);
  if (year) params.set("year", year);
  if (material) params.set("material", String(material));
  if (page > 1) params.set("page", String(page));
  if (pageSize !== defaultPageSize) params.set("size", String(pageSize));
  return params.size ? `${path}?${params}` : path;
}

async function RequestPopup({ session, closeHref, detailId, editId, create, history }: {
  session: WarehouseSession; history: RequestHistoryScope; closeHref: string;
  detailId?: number; editId?: number; create: boolean;
}) {
  if (detailId) {
    const data = await readTrackedRequest(detailId, session, history).then(async (detail) => ({
      detail,
      canEdit: detail?.header.status === "N" && Boolean(await readRequestDraft(detailId, session)),
    })).catch(() => undefined);
    if (!data) return popupError;
    const { detail, canEdit } = data;
    if (!detail) return <p role="alert" className="alert alert-warning">ไม่พบใบขอเบิกที่คุณมีสิทธิ์ดูในแท็บนี้</p>;
    const { header, lines } = detail;
    const canManage = session.role === "admin";
    return <TrackingRequestPopup key={detailId} closeHref={closeHref}
      title={`ใบขอเบิก ${header.number}/${header.year}`}>
      <h3 className="h6">{header.subject}</h3>
      <dl className="row">
        <dt className="col-sm-4">วันที่ขอเบิก</dt><dd className="col-sm-8">{formatRequestDate(header.date)}</dd>
        <dt className="col-sm-4">สถานะ</dt><dd className="col-sm-8">{statusLabels[header.status] || header.status || "—"}</dd>
        <dt className="col-sm-4">หน่วยงานย่อย</dt><dd className="col-sm-8">{header.department || "—"}</dd>
        <dt className="col-sm-4">รหัสผู้ขอเบิก</dt><dd className="col-sm-8">{header.requester || "—"}</dd>
        <dt className="col-sm-4">หมายเหตุ</dt><dd className="col-sm-8">{header.remarks || "—"}</dd>
      </dl>
      <h3 className="h6">วัสดุที่ขอ</h3>
      {lines.length ? <ul>
        {lines.map((line, index) => <li key={index}>{line.name ?? `วัสดุ #${line.id}`} · {line.quantity} {line.unit}</li>)}
      </ul> : <p>ใบนี้ไม่มีรายการวัสดุ</p>}
      <div className="d-flex flex-wrap justify-content-end gap-2">
        <Link href={`/requisitions/print?id=${detailId}`} className="btn btn-outline-primary">พิมพ์ใบขอเบิก</Link>
        {header.status === "F" && <Link href={`/requisitions/print?id=${detailId}&kind=issue`}
          className="btn btn-outline-primary">พิมพ์ใบจ่าย</Link>}
        <Link href={closeHref} scroll={false} replace className="btn btn-outline-secondary">ปิดรายละเอียด</Link>
        {canEdit && <Link href={addSelection(closeHref, "edit", String(detailId))} scroll={false}
          replace className="btn btn-primary">แก้ไข</Link>}
      </div>
      {canManage && <StatusForm key={detailId} id={detailId} revision={header.revision} current={header.status} />}
    </TrackingRequestPopup>;
  }

  if (!create && !editId) return null;
  if (session.role !== "admin" && (!session.departmentId || session.departmentId === "0")) {
    return <p role="alert" className="alert alert-warning">บัญชีนี้ยังไม่มีหน่วยงานสำหรับบันทึกใบขอเบิก</p>;
  }
  const draft = editId ? await readRequestDraft(editId, session).catch(() => null) : undefined;
  if (draft === null) return popupError;
  if (editId && !draft) return <p role="alert" className="alert alert-warning">ไม่พบใบขอเบิกที่คุณมีสิทธิ์แก้ไข</p>;
  const options = await readRequestOptions(session).catch(() => undefined);
  if (!options) return popupError;
  const year = draft ? String(draft.year ?? "").replace(/^\d{2}$/, "25$&") : String(session.fiscalYear);
  return <RequestForm key={draft?.id ?? "new"} draft={draft} options={options}
    requesterId={session.staffId} year={year} closeHref={closeHref}
    unavailable={!options.people.length || (!draft && !options.subdepartments.length)}
    date={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format()} />;
}

function addSelection(href: string, name: string, value: string) {
  const params = new URLSearchParams(href.split("?")[1]);
  params.set(name, value);
  return `${path}?${params}`;
}

async function RequestsContent({ searchParams }: Pick<Page, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed") return null;
  const params = await searchParams;
  const isAdmin = access.session.role === "admin";
  const history = isAdmin && (params.history === "personal" || params.history === "department") ? params.history : "visible";
  const requestedGroup = params.group === "new" || params.group === "working" ? params.group : undefined;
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
      requestedGroup, year, material);
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดรายการใบขอเบิกไม่สำเร็จ กรุณาลองใหม่</p>;
  }

  const { page, total, totals, years, issuedMaterials, activeGroup } = listing;
  const group = activeGroup === requestedGroup ? requestedGroup ?? "all" : "all";
  const visibleTabs = groupKeys.filter((tab) => isAdmin || tab === "all" || totals[tab] > 0);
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
  const rows = listing.rows.map((row) => {
    const href = addSelection(currentHref, "id", String(row.id));
    return {
      id: row.id, reference: `${row.number}/${row.year}`, href,
      date: formatRequestDate(row.date), subject: row.subject, department: row.department,
      requester: row.requester, status: row.status,
    };
  });

  return <div className="d-grid gap-3">
    <section className="x-grid tracking-section" aria-label="รายการใบขอเบิก">
      <nav className="nav nav-underline gap-3 border-bottom px-3 pt-1" aria-label="สถานะใบขอเบิก">
        {visibleTabs.map((tab) =>
          <Link key={tab} href={requestHref(history, tab, query, 1, pageSize, year, material)} scroll={false}
            className={`nav-link d-inline-flex align-items-center gap-2${tab === group ? " active" : ""}`}
            aria-current={tab === group ? "page" : undefined}>
            {groupTabs[tab]}
            <span className={`badge rounded-pill ${tab === group ? "text-bg-primary" : "bg-body-tertiary text-body"}`}>
              {totals[tab].toLocaleString("th-TH")}
            </span>
          </Link>)}
      </nav>
      <div className="x-grid-head px-3 py-3 d-flex flex-wrap gap-2 align-items-start">
        <form className="d-flex flex-wrap align-items-center gap-2 flex-grow-1" action={path} method="get" role="search">
          {group !== "all" && <input type="hidden" name="group" value={group} />}
          {pageSize !== defaultPageSize && <input type="hidden" name="size" value={pageSize} />}
          <label className="visually-hidden" htmlFor="request-search">ค้นหาใบขอเบิกด้วยเลขที่หรือเรื่อง</label>
          <div className="input-group request-search-field">
            <span className="input-group-text bg-body" aria-hidden="true">
              <svg width="16" height="16" fill="currentColor"><use href="/red-wyvern-ui-kit/icons/free.svg#cil-search" /></svg>
            </span>
            <input key={query} className="form-control" id="request-search" name="q" type="search"
              defaultValue={query} maxLength={150} placeholder="ค้นหาเลขที่ใบขอเบิกหรือเรื่อง" />
          </div>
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
          <button type="submit" className="btn btn-outline-secondary">ค้นหา</button>
          {(query || year || activeFilterCount > 0) && <Link href={requestHref("visible", group, "", 1, pageSize)} className="btn btn-outline-secondary">ล้างการค้นหา</Link>}
        </form>
        <Link href={addSelection(currentHref, "new", "1")} prefetch={false} scroll={false} aria-haspopup="dialog"
          className="btn btn-primary">+ สร้างใบขอเบิก</Link>
      </div>
      <TrackingGrid rows={rows}
        emptyMessage={query || year || material ? "ไม่พบใบขอเบิกที่ตรงกับตัวกรอง" : "ยังไม่มีใบขอเบิก"} />
      <HistoryPager href={requestHref(history, group, query, 1, pageSize, year, material)} page={page} pageSize={pageSize}
        total={total} maxPageSize={maxPageSize} />
    </section>
    <Suspense fallback={<p role="status">กำลังเปิดใบขอเบิก…</p>}>
      <RequestPopup session={access.session} history={history} closeHref={currentHref}
        detailId={positiveId(params.id)} editId={positiveId(params.edit)} create={params.new === "1"} />
    </Suspense>
  </div>;
}

export default function RequisitionPage({ searchParams }: Page) {
  return <Suspense fallback={<p role="status">กำลังโหลดใบขอเบิก…</p>}>
    <IssuanceShell active="requests"><RequestsContent searchParams={searchParams} /></IssuanceShell>
  </Suspense>;
}

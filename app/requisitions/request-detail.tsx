import Link from "next/link";
import { materialsLine } from "@/lib/requisitions/material-summary";
import { readRequestDraft } from "@/lib/requisitions/read-requests";
import { statusLabels } from "@/lib/requisitions/status";
import { readTrackedRequest, type RequestHistoryScope } from "@/lib/requisitions/track-requests";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { StatusPill } from "../status-pill";
import "./request-detail.css";
import { RequestDetailLines } from "./request-detail-lines";
import { formatRequestDateTime, pageHref } from "./request-links";
import { StatusForm } from "./tracking/status-form";

const loadError = <p role="alert" className="alert alert-danger">เปิดใบขอเบิกไม่สำเร็จ กรุณาลองใหม่</p>;
const statusTones = { N: "brand", P: "info", R: "warn", F: "ok", C: "stop" } as const;
const pageTitle = <h1 className="warehouse-page-title">รายละเอียดใบขอเบิก</h1>;

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg className={`icon icon-sm ${className}`.trim()} width="16" height="16" fill="currentColor" aria-hidden="true">
      <use href={`/red-wyvern-ui-kit/icons/free.svg#cil-${name}`} />
    </svg>
  );
}

function MetaItem({ icon, label, value, wide = false }: { icon: string; label: string; value?: string | null; wide?: boolean }) {
  return <div className={wide ? "request-meta-wide" : undefined}>
    <dt><Icon name={icon} />{label}</dt>
    <dd className={value ? undefined : "request-meta-empty"}>{value || "—"}</dd>
  </div>;
}

/** Request details page body: summary card, materials grid, print / edit actions and the admin status form. */
export async function RequestDetail({ id, history, listHref }: { id: number; history: RequestHistoryScope; listHref: string }) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed") return null;
  const { session } = access;
  const result = await readTrackedRequest(id, session, history)
    .then(async (detail) => ({
      detail,
      canEdit: detail?.header.status === "N" && Boolean(await readRequestDraft(id, session)),
    }))
    .catch(() => undefined);
  if (!result) return <>{pageTitle}{loadError}</>;
  const { detail, canEdit } = result;
  if (!detail) return <>{pageTitle}<p role="alert" className="alert alert-warning">ไม่พบใบขอเบิกที่คุณมีสิทธิ์ดูในแท็บนี้</p></>;
  const { header, lines } = detail;
  const statusLabel = statusLabels[header.status] || header.status || "—";
  const rows = lines.map((line, index) => ({
    id: line.id,
    order: index + 1,
    name: line.name ?? `วัสดุ #${line.id}`,
    quantity: line.quantity ?? "",
    unit: line.unit ?? "",
  }));

  return <div className="d-grid gap-4">
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
      <h1 className="warehouse-page-title mb-0">รายละเอียดใบขอเบิก</h1>
      <div className="d-flex flex-wrap gap-2">
        <Link href={`/requisitions/print?id=${id}`} className="btn btn-outline-secondary d-inline-flex align-items-center gap-1">
          <Icon name="print" />พิมพ์ใบขอเบิก
        </Link>
        {header.status === "F" && <Link href={`/requisitions/print?id=${id}&kind=issue`} className="btn btn-outline-secondary d-inline-flex align-items-center gap-1">
          <Icon name="print" />พิมพ์ใบจ่าย
        </Link>}
        {canEdit && <Link href={pageHref(`/requisitions/${id}/edit`, listHref)} className="btn btn-primary d-inline-flex align-items-center gap-1">
          <Icon name="pencil" />แก้ไข
        </Link>}
      </div>
    </div>

    <section className="card mb-0" aria-labelledby="request-general-title">
      <div className="x-grid-head">
        <h2 className="h6 mb-0" id="request-general-title">รายละเอียดทั่วไป</h2>
      </div>
      <div className="card-body">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div className="min-w-0">
            <div className="request-doc-no">ใบขอเบิก {header.number}/{header.year}</div>
            <h3 className="h4 mb-0 request-materials">{materialsLine(lines.map((line) => line.name)) || "—"}</h3>
          </div>
          <StatusPill tone={statusTones[header.status] ?? "neutral"} label={statusLabel} />
        </div>
        <dl className="request-meta">
          <MetaItem icon="calendar" label="วันที่ขอเบิก" value={formatRequestDateTime(header.date)} />
          <MetaItem icon="user" label="รหัสผู้ขอเบิก" value={header.requester} />
          <MetaItem icon="notes" label="หมายเหตุ" value={header.remarks} wide />
        </dl>
      </div>
    </section>

    <section className="x-grid mb-0" aria-labelledby="request-lines-title">
      <div className="x-grid-head">
        <h2 className="h6 mb-0" id="request-lines-title">รายการที่ขอเบิก</h2>
        <div className="x-grid-count">ทั้งหมด <b>{rows.length.toLocaleString("th-TH")}</b> รายการ</div>
      </div>
      <RequestDetailLines rows={rows} />
    </section>

    {session.role === "admin" && <StatusForm key={id} card
      id={header.id} revision={header.revision} current={header.status} />}
  </div>;
}

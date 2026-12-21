import Link from "next/link";
import { readRequestDraft } from "@/lib/requisitions/read-requests";
import { statusLabels } from "@/lib/requisitions/status";
import { readTrackedRequest, type RequestHistoryScope } from "@/lib/requisitions/track-requests";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { formatRequestDateTime, pageHref } from "./request-links";
import { StatusForm } from "./tracking/status-form";

const loadError = <p role="alert" className="alert alert-danger">เปิดใบขอเบิกไม่สำเร็จ กรุณาลองใหม่</p>;

/** Request details page body: same fields, print links, edit button and admin status form as the former popup. */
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
  if (!result) return loadError;
  const { detail, canEdit } = result;
  if (!detail) return <p role="alert" className="alert alert-warning">ไม่พบใบขอเบิกที่คุณมีสิทธิ์ดูในแท็บนี้</p>;
  const { header, lines } = detail;

  return <div className="card">
    <div className="card-header"><h2 className="h5 mb-0">ใบขอเบิก {header.number}/{header.year}</h2></div>
    <div className="card-body">
      <h3 className="h6">{header.subject}</h3>
      <dl className="row">
        <dt className="col-sm-4">วันที่ขอเบิก</dt><dd className="col-sm-8">{formatRequestDateTime(header.date)}</dd>
        <dt className="col-sm-4">สถานะ</dt><dd className="col-sm-8">{statusLabels[header.status] || header.status || "—"}</dd>
        <dt className="col-sm-4">หน่วยงานย่อย</dt><dd className="col-sm-8">{header.department || "—"}</dd>
        <dt className="col-sm-4">รหัสผู้ขอเบิก</dt><dd className="col-sm-8">{header.requester || "—"}</dd>
        <dt className="col-sm-4">หมายเหตุ</dt><dd className="col-sm-8">{header.remarks || "—"}</dd>
      </dl>
      <h3 className="h6">วัสดุที่ขอ</h3>
      {lines.length ? <ul>
        {lines.map((line, index) => <li key={`${line.id}-${index}`}>
          {line.name ?? `วัสดุ #${line.id}`} · {line.quantity} {line.unit}
        </li>)}
      </ul> : <p className="text-body-secondary">ใบนี้ไม่มีรายการวัสดุ</p>}
      <div className="d-flex flex-wrap justify-content-end gap-2">
        <Link href={`/requisitions/print?id=${id}`} className="btn btn-outline-primary">พิมพ์ใบขอเบิก</Link>
        {header.status === "F" && <Link href={`/requisitions/print?id=${id}&kind=issue`} className="btn btn-outline-primary">พิมพ์ใบจ่าย</Link>}
        <Link href={listHref} className="btn btn-outline-secondary">กลับไปรายการ</Link>
        {canEdit && <Link href={pageHref(`/requisitions/${id}/edit`, listHref)} className="btn btn-primary">แก้ไข</Link>}
      </div>
      {session.role === "admin" && <StatusForm key={id}
        id={header.id} revision={header.revision} current={header.status} />}
    </div>
  </div>;
}

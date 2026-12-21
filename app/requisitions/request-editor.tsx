import type { ReactNode } from "react";
import { readRequestDraft, readRequestOptions } from "@/lib/requisitions/read-requests";
import { fiscalYearSuffix, readNextRequestNumber } from "@/lib/requisitions/request-number";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { RequestForm } from "./request-form";
import { formatRequestDateTime } from "./request-links";

const loadError = <p role="alert" className="alert alert-danger">เปิดใบขอเบิกไม่สำเร็จ กรุณาลองใหม่</p>;

/** Create (no `editId`) or edit form rendered inline in a page; the requester, unit and date come from the server. */
export async function RequestEditor({ editId, closeHref, title }: { editId?: number; closeHref: string; title: string }) {
  const withTitle = (content: ReactNode) => <><h1 className="warehouse-page-title">{title}</h1>{content}</>;
  const access = await readWarehouseAccess();
  if (access.status !== "allowed") return null;
  const { session } = access;
  if (session.role !== "admin" && (!session.departmentId || session.departmentId === "0")) {
    return withTitle(<p role="alert" className="alert alert-warning">บัญชีนี้ยังไม่มีหน่วยงานสำหรับบันทึกใบขอเบิก</p>);
  }
  const draft = editId ? await readRequestDraft(editId, session).catch(() => null) : undefined;
  if (draft === null) return withTitle(loadError);
  if (editId && !draft) return withTitle(<p role="alert" className="alert alert-warning">ไม่พบใบขอเบิกที่คุณมีสิทธิ์แก้ไข</p>);
  const year = fiscalYearSuffix(session.fiscalYear);
  const [options, predicted] = await Promise.all([
    readRequestOptions(session).catch(() => undefined),
    draft ? undefined : readNextRequestNumber(year).catch(() => undefined),
  ]);
  if (!options) return withTitle(loadError);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format();
  return <RequestForm title={title} key={draft?.id ?? "new"} draft={draft} options={options} closeHref={closeHref}
    dateLabel={draft ? formatRequestDateTime(draft.date) : formatRequestDateTime(today)}
    numberLabel={draft ? `${draft.number}/${draft.year}` : predicted ? `${predicted}/${year}` : "กำหนดเมื่อบันทึก"} />;
}

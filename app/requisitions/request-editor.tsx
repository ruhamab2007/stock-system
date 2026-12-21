import { readRequestDraft, readRequestOptions } from "@/lib/requisitions/read-requests";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { RequestForm } from "./request-form";

const loadError = <p role="alert" className="alert alert-danger">เปิดใบขอเบิกไม่สำเร็จ กรุณาลองใหม่</p>;

/** Create (no `editId`) or edit form rendered inline in a page; permission checks match the former popup. */
export async function RequestEditor({ editId, closeHref }: { editId?: number; closeHref: string }) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed") return null;
  const { session } = access;
  if (session.role !== "admin" && (!session.departmentId || session.departmentId === "0")) {
    return <p role="alert" className="alert alert-warning">บัญชีนี้ยังไม่มีหน่วยงานสำหรับบันทึกใบขอเบิก</p>;
  }
  const draft = editId ? await readRequestDraft(editId, session).catch(() => null) : undefined;
  if (draft === null) return loadError;
  if (editId && !draft) return <p role="alert" className="alert alert-warning">ไม่พบใบขอเบิกที่คุณมีสิทธิ์แก้ไข</p>;
  const options = await readRequestOptions(session).catch(() => undefined);
  if (!options) return loadError;
  const year = draft ? String(draft.year ?? "").replace(/^\d{2}$/, "25$&") : String(session.fiscalYear);
  return <RequestForm key={draft?.id ?? "new"} draft={draft} options={options} requesterId={session.staffId} year={year}
    closeHref={closeHref} unavailable={!options.people.length || (!draft && !options.subdepartments.length)}
    date={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format()} />;
}

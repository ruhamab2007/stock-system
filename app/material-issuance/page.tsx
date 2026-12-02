import { Suspense } from "react";
import {
  listPendingRequisitions,
  readPendingRequisition,
} from "@/lib/material-issuance/read-requisitions";
import { IssuanceWorkspace } from "./issuance-workspace";
import { IssuanceShell } from "./issuance-shell";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { readRequestPeople } from "@/lib/requisitions/read-requests";

type IssuancePageProps = PageProps<"/material-issuance">;
type Requisition = NonNullable<Awaited<ReturnType<typeof readPendingRequisition>>>;

const inputDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" });

async function IssuanceContent({ searchParams }: Pick<IssuancePageProps, "searchParams">) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;
  const { requisition } = await searchParams;

  const selectedId = typeof requisition === "string" && /^\d+$/.test(requisition)
    ? Number(requisition)
    : 0;

  let pending: Awaited<ReturnType<typeof listPendingRequisitions>>;
  let selected: Requisition | null;
  let people: Awaited<ReturnType<typeof readRequestPeople>>;
  try {
    [pending, selected, people] = await Promise.all([
      listPendingRequisitions(),
      selectedId ? readPendingRequisition(selectedId) : null,
      selectedId ? readRequestPeople(access.session) : [],
    ]);
  } catch {
    return <p className="alert alert-danger mb-0" role="alert">โหลดข้อมูลใบขอเบิกไม่สำเร็จ กรุณาลองใหม่</p>;
  }

  return (
    <IssuanceWorkspace key={selectedId || "new"} pending={pending}
      initialSelection={selected ? { requisition: selected, people } : null}
      initialMissing={Boolean(requisition) && !selected}
      issuedDate={inputDate.format()} />
  );
}

export default function MaterialIssuancePage(props: IssuancePageProps) {
  return (
    <Suspense fallback={<p role="status">กำลังโหลดรายการรอจ่าย…</p>}>
      <IssuanceShell active="issue">
        <IssuanceContent searchParams={props.searchParams} />
      </IssuanceShell>
    </Suspense>
  );
}

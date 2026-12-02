"use server";

import { readPendingRequisition } from "@/lib/material-issuance/read-requisitions";
import { readRequestPeople } from "@/lib/requisitions/read-requests";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";

export async function loadPendingRequisition(id: number) {
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) return null;
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") return null;

  const requisition = await readPendingRequisition(id);
  if (!requisition) return null;
  return { requisition, people: await readRequestPeople(access.session) };
}

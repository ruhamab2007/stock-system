import { cache } from "react";
import type { RowDataPacket } from "mysql2/promise";
import { getStaffPool } from "../material-issuance/staff-database";
import { getWarehouseRole } from "./account";
import { readWarehouseSession } from "./session";

export const readWarehouseAccess = cache(async () => {
  const session = await readWarehouseSession();
  if (!session) return { status: "signed-out" } as const;

  try {
    const pool = getStaffPool();
    if (!pool) return { status: "unavailable" } as const;

    const [staff] = await pool.execute<(RowDataPacket & { departmentId: string | null })[]>(
      "SELECT CAST(DEPT_ID AS CHAR) AS departmentId FROM STAFF_INFO WHERE STAFF_ID = ? LIMIT 2",
      [session.staffId],
    );
    if (staff.length !== 1) return { status: "denied" } as const;

    const role = await getWarehouseRole(session.staffId);
    const departmentId = staff[0].departmentId?.trim() ?? "";
    return { status: "allowed", session: { ...session, role, departmentId } } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
});

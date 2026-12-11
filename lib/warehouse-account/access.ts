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

    const [staff] = await pool.execute<(RowDataPacket & {
      departmentId: string | null;
      departmentName: string | null;
      uniStaffId: string | null;
    })[]>(
      `SELECT CAST(s.DEPT_ID AS CHAR) AS departmentId, d.DEPT_NAME_TH AS departmentName, s.UNI_STAFF_ID AS uniStaffId
       FROM STAFF_INFO s LEFT JOIN DEPT d ON d.DEPT_ID = s.DEPT_ID
       WHERE s.STAFF_ID = ? LIMIT 2`,
      [session.staffId],
    );
    if (staff.length !== 1) return { status: "denied" } as const;

    const role = await getWarehouseRole(session.staffId);
    const departmentId = staff[0].departmentId?.trim() ?? "";
    const departmentName = staff[0].departmentName?.trim() ?? "";
    const uniStaffId = staff[0].uniStaffId?.trim() ?? "";
    return {
      status: "allowed",
      session: { ...session, role, departmentId, departmentName, uniStaffId: /^\d{7}$/.test(uniStaffId) ? uniStaffId : "" },
    } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
});

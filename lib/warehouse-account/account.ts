import type { RowDataPacket } from "mysql2/promise";
import { getStaffPool } from "../material-issuance/staff-database";
import { getStockPool } from "../material-issuance/stock-database";

export type WarehouseAccount = {
  staffId: string;
  departmentId: string;
  name: string;
  role: "admin" | "user";
};

export async function getWarehouseRole(staffId: string): Promise<WarehouseAccount["role"]> {
  const [roles] = await getStockPool().execute<(RowDataPacket & { level: string | number })[]>(
    "SELECT level FROM `user` WHERE staff_id = ? LIMIT 2",
    [staffId],
  );
  if (roles.length > 1) throw new Error("Staff role mapping is ambiguous.");
  return String(roles[0]?.level) === "1" ? "admin" : "user";
}

export async function verifyWarehouseAccount(login: string, password: string): Promise<WarehouseAccount | null> {
  const pool = getStaffPool();
  if (!pool || (process.env.NODE_ENV === "production" && !process.env.STAFF_DATABASE_TLS_CA)) {
    throw new Error("Verified TLS configuration for the staff database is required.");
  }

  const [accounts] = await pool.execute<(RowDataPacket & {
    staffId: string;
    departmentId: string | null;
    name: string;
  })[]>(
    `SELECT CAST(STAFF_ID AS CHAR) AS staffId, CAST(DEPT_ID AS CHAR) AS departmentId,
            TRIM(CONCAT_WS(' ', FNAME_TH, SNAME_TH)) AS name
     FROM STAFF_INFO WHERE LOGIN = ? AND BINARY PASSWORD = BINARY ? LIMIT 2`,
    [login, password],
  );
  const account = accounts[0];
  if (accounts.length !== 1 || !account || !/^\d{1,15}$/.test(account.staffId) ||
      Number(account.staffId) === 0) return null;

  return {
    staffId: account.staffId,
    departmentId: account.departmentId ?? "",
    name: account.name || login,
    role: await getWarehouseRole(account.staffId),
  };
}

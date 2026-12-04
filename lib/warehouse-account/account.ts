import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";
import { authenticateStaff } from "./identity";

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
  const identity = await authenticateStaff(login, password);
  if (!identity) return null;

  return {
    staffId: identity.staffId,
    departmentId: identity.departmentId,
    name: identity.displayName,
    role: await getWarehouseRole(identity.staffId),
  };
}

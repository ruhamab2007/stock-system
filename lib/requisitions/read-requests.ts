import type { RowDataPacket } from "mysql2/promise";
import { getStaffPool } from "../material-issuance/staff-database";
import { getStockPool } from "../material-issuance/stock-database";
import type { WarehouseSession } from "../warehouse-account/session";

export const restrictedDepartments = ["210", "215", "220", "225", "230", "235", "240"];
export type RequestOption = { id: number; name: string };
type StaffOption = { id: string; name: string; department: string };
type MaterialOption = RequestOption & { stock: number; threshold: number | null; unit: string | null };
type DepartmentOption = RequestOption & { department: string };
export type DraftSummary = { id: number; number: string; year: string; subject: string };
export type RequestDraft = DraftSummary & {
  date: string; requester: string; subdepartment: number; remarks: string; revision: number;
  lines: { materialId: number; quantity: number; name: string | null }[];
};

export async function readRequester(id: string): Promise<StaffOption | undefined> {
  const pool = getStaffPool();
  if (!pool) return undefined;
  const [rows] = await pool.execute<(RowDataPacket & StaffOption)[]>(
    `SELECT CAST(STAFF_ID AS CHAR) AS id, TRIM(CONCAT_WS(' ', FNAME_TH, SNAME_TH)) AS name,
     CAST(DEPT_ID AS CHAR) AS department FROM STAFF_INFO WHERE STAFF_ID = ? AND ACTIVE = '1' LIMIT 2`,
    [id],
  );
  return rows.length === 1 ? rows[0] : undefined;
}

export async function readRequestMaterials(departmentId: string): Promise<MaterialOption[]> {
  const [materials] = await getStockPool().execute<(RowDataPacket & MaterialOption)[]>(
    `SELECT i.item_id AS id, i.item_name AS name, i.stock_now AS stock, i.item_warn AS threshold, i.unit
     FROM item i JOIN item_type t ON i.type_id = t.type_id
     WHERE (i.status = 'Y' OR i.status IS NULL) AND t.status = 'Y' AND i.stock_now > 0
       AND (0 = ? OR i.pay_dept = 'Y') ORDER BY i.item_name, i.item_id`,
    [Number(restrictedDepartments.includes(departmentId))],
  );
  return materials;
}

export async function readRequestOptions(session: WarehouseSession) {
  const stock = getStockPool();
  const admin = session.role === "admin";
  const [[subdepartments], people, materials] = await Promise.all([
    stock.execute<(RowDataPacket & DepartmentOption)[]>(
      `SELECT subdept_id AS id, subdept_name AS name, dept_id AS department
       FROM sub_dept WHERE subdept_id > 0 AND status = 'Y' AND (1 = ? OR dept_id = ?)
       ORDER BY subdept_name, subdept_id`, [Number(admin), session.departmentId],
    ),
    readRequestPeople(session),
    readRequestMaterials(session.departmentId),
  ]);
  return { subdepartments, people, materials };
}

export async function readRequestPeople(session: Pick<WarehouseSession, "role" | "departmentId">) {
  const staff = getStaffPool();
  if (!staff) throw new Error("Staff database is required.");
  const [people] = await staff.execute<(RowDataPacket & StaffOption)[]>(
    `SELECT CAST(STAFF_ID AS CHAR) AS id, TRIM(CONCAT_WS(' ', FNAME_TH, SNAME_TH)) AS name,
     CAST(DEPT_ID AS CHAR) AS department FROM STAFF_INFO
     WHERE ACTIVE = '1' AND STAFF_ID > 0 AND (1 = ? OR DEPT_ID = ?) ORDER BY FNAME_TH, STAFF_ID`,
    [Number(session.role === "admin"), session.departmentId],
  );
  return people;
}

export async function readRequestDraft(id: number, session: WarehouseSession): Promise<RequestDraft | undefined> {
  const pool = getStockPool();
  const [headers] = await pool.execute<(RowDataPacket & Omit<RequestDraft, "lines">)[]>(
    `SELECT b.beg_id AS id, b.beg_no AS number, b.bg_year AS year, b.beg_date AS date,
      b.beg_staff AS requester, CAST(b.subdept_id AS UNSIGNED) AS subdepartment, b.detail AS subject,
      b.remark AS remarks, b.request_revision AS revision
     FROM beg_pasadu b LEFT JOIN sub_dept s ON s.subdept_id = b.subdept_id
     WHERE b.beg_id = ? AND b.beg_staff = ? AND b.status = 'N'
       AND (1 = ? OR (s.dept_id = ? AND s.dept_id NOT IN ('','0')))
       AND NOT EXISTS (SELECT 1 FROM stock_dec d WHERE d.beg_id = b.beg_id)
       AND NOT EXISTS (SELECT 1 FROM stock_res r WHERE r.beg_id = b.beg_id AND r.res_status = 'F')`,
    [id, session.staffId, Number(session.role === "admin"), session.departmentId],
  );
  const header = headers[0];
  if (!header) return undefined;
  const [lines] = await pool.execute<(RowDataPacket & RequestDraft["lines"][number])[]>(
    `SELECT r.item_id AS materialId, r.res_amt AS quantity, i.item_name AS name
     FROM stock_res r LEFT JOIN item i ON i.item_id = r.item_id
     WHERE r.beg_id = ? AND r.res_status <> 'C' ORDER BY r.Id_stockRes`,
    [id],
  );
  return { ...header, lines };
}

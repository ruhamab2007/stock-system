import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";
import type { WarehouseSession } from "../warehouse-account/session";
import { restrictedDepartments } from "./read-requests";
import { fiscalYearSuffix } from "./request-number";

/** beg_pasadu.detail is NOT NULL with no default and legacy readers show it, so new requests get this subject. */
export const defaultSubject = "ขอเบิกวัสดุ";

/** Requester, unit and request date/time are never taken from the client: the server derives them. */
export type RequestInput = {
  id?: number; revision?: number; remarks: string; lines: { materialId: number; quantity: number }[];
};
type Result = { status: "saved"; id: number; number: string; year: string } |
  { status: "denied" | "stale" | "reference" | "stock" };
type Draft = RowDataPacket & {
  id: number; number: string; year: string; status: string; subdepartment: string; revision: number;
};
type Line = RowDataPacket & { id: number; materialId: number; status: string };

async function issueNumber(connection: PoolConnection, year: string): Promise<string> {
  await connection.execute(
    "INSERT INTO requisition_number (fiscal_year) VALUES (?) ON DUPLICATE KEY UPDATE last_number = last_number",
    [year],
  );
  const [[counter]] = await connection.execute<(RowDataPacket & { lastNumber: number })[]>(
    `SELECT last_number AS lastNumber FROM requisition_number WHERE fiscal_year = ? FOR UPDATE`, [year],
  );
  const [[legacy]] = await connection.execute<(RowDataPacket & { lastNumber: number })[]>(
    `SELECT COALESCE(MAX(CAST(beg_no AS UNSIGNED)), 0) AS lastNumber
     FROM beg_pasadu WHERE bg_year = ? AND beg_no REGEXP '^[0-9]{1,10}$'`, [year],
  );
  const next = Math.max(Number(counter.lastNumber), Number(legacy.lastNumber)) + 1;
  if (next > 9_999_999_999) throw new Error("Requisition number sequence exhausted.");
  await connection.execute("UPDATE requisition_number SET last_number = ? WHERE fiscal_year = ?", [next, year]);
  return String(next);
}

const bangkokClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

/** Server time as a Bangkok wall-clock `YYYY-MM-DD HH:mm:ss` string for the DATETIME column `beg_date`. */
function bangkokNow(): string {
  return bangkokClock.format(new Date());
}

/** Unit of a new request: the requester's latest unit still open in their department, else the lowest open unit. */
async function defaultSubdepartment(connection: PoolConnection, session: WarehouseSession): Promise<number | undefined> {
  const admin = Number(session.role === "admin");
  const [latest] = await connection.execute<(RowDataPacket & { id: number })[]>(
    `SELECT CAST(s.subdept_id AS UNSIGNED) AS id FROM beg_pasadu b JOIN sub_dept s ON s.subdept_id = b.subdept_id
     WHERE b.beg_staff = ? AND s.subdept_id > 0 AND s.status = 'Y' AND (1 = ? OR s.dept_id = ?)
     ORDER BY b.beg_id DESC LIMIT 1`, [session.staffId, admin, session.departmentId],
  );
  if (latest[0]) return latest[0].id;
  const [first] = await connection.execute<(RowDataPacket & { id: number })[]>(
    `SELECT subdept_id AS id FROM sub_dept WHERE subdept_id > 0 AND status = 'Y' AND (1 = ? OR dept_id = ?)
     ORDER BY subdept_id LIMIT 1`, [admin, session.departmentId],
  );
  return first[0]?.id;
}

async function writeRequest(connection: PoolConnection, input: RequestInput, session: WarehouseSession): Promise<Result> {
  const [engines] = await connection.execute<(RowDataPacket & { engine: string })[]>(
    `SELECT ENGINE AS engine FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME IN ('beg_pasadu', 'stock_res', 'item', 'sub_dept', 'requisition_number')`,
  );
  if (engines.length !== 5 || engines.some(({ engine }) => engine !== "InnoDB")) {
    throw new Error("Transactional requisition migration is required.");
  }

  let draft: Draft | undefined;
  let formerLines: Line[] = [];
  const admin = session.role === "admin";
  if (input.id !== undefined) {
    const [rows] = await connection.execute<Draft[]>(
      `SELECT beg_id AS id, beg_no AS number, bg_year AS year, status, subdept_id AS subdepartment,
        request_revision AS revision FROM beg_pasadu WHERE beg_id = ? AND beg_staff = ? FOR UPDATE`,
      [input.id, session.staffId],
    );
    draft = rows[0];
    if (!draft) return { status: "denied" };
    if (!admin) {
      const [scope] = await connection.execute<RowDataPacket[]>(
        "SELECT subdept_id FROM sub_dept WHERE subdept_id = ? AND dept_id = ? FOR SHARE",
        [draft.subdepartment, session.departmentId],
      );
      if (!scope.length) return { status: "denied" };
    }
    if (draft.status !== "N" || draft.revision !== input.revision) return { status: "stale" };
    const [history] = await connection.execute<RowDataPacket[]>(
      "SELECT Id_stockDec FROM stock_dec WHERE beg_id = ? LIMIT 1", [input.id],
    );
    [formerLines] = await connection.execute<Line[]>(
      `SELECT Id_stockRes AS id, item_id AS materialId, res_status AS status FROM stock_res
       WHERE beg_id = ? AND res_status <> 'C' ORDER BY Id_stockRes FOR UPDATE`, [input.id],
    );
    if (history.length || formerLines.some((line) => line.status === "F")) return { status: "stale" };
  }

  const subdepartment = draft ? Number(draft.subdepartment) : await defaultSubdepartment(connection, session);
  if (!subdepartment) return { status: "reference" };
  const [departments] = await connection.execute<RowDataPacket[]>(
    `SELECT subdept_id FROM sub_dept WHERE subdept_id = ? AND (1 = ? OR dept_id = ?)
      AND (status = 'Y' OR subdept_id = ?) FOR SHARE`,
    [subdepartment, Number(admin), session.departmentId, draft?.subdepartment ?? 0],
  );
  if (departments.length !== 1) return { status: "reference" };

  const restricted = Number(restrictedDepartments.includes(session.departmentId));
  for (const line of [...input.lines].sort((a, b) => a.materialId - b.materialId)) {
    const [materials] = await connection.execute<(RowDataPacket & { stock: number })[]>(
      `SELECT i.stock_now AS stock FROM item i JOIN item_type t ON t.type_id = i.type_id
       WHERE i.item_id = ? AND (i.status = 'Y' OR i.status IS NULL) AND t.status = 'Y'
       AND (0 = ? OR i.pay_dept = 'Y') FOR SHARE`,
      [line.materialId, restricted],
    );
    if (!materials[0] || line.quantity > materials[0].stock) return { status: "stock" };
  }

  const year = draft?.year ?? fiscalYearSuffix(session.fiscalYear);
  const number = draft?.number ?? await issueNumber(connection, year);
  let id: number;
  if (draft) {
    // The request date/time, requester and unit stay as first recorded; only the remarks change; the subject (detail) is left untouched.
    id = draft.id;
    await connection.execute(
      `UPDATE beg_pasadu SET remark=?, request_revision=request_revision+1 WHERE beg_id=?`,
      [input.remarks, id],
    );
  } else {
    const [header] = await connection.execute<ResultSetHeader>(
      `INSERT INTO beg_pasadu (bg_year,beg_no,beg_date,subdept_id,beg_staff,detail,remark,beg_baht,beg_baht_real,status)
       VALUES (?,?,?,?,?,?,?,0,0,'N')`,
      [year, number, bangkokNow(), String(subdepartment), session.staffId, defaultSubject, input.remarks],
    );
    id = header.insertId;
  }
  const remaining = new Set(formerLines.map((line) => line.id));
  for (const line of input.lines) {
    const previous = formerLines.find((former) => former.materialId === line.materialId);
    if (previous) {
      remaining.delete(previous.id);
      await connection.execute(
        "UPDATE stock_res SET res_amt = ? WHERE Id_stockRes = ?", [line.quantity, previous.id],
      );
    } else {
      await connection.execute(
        "INSERT INTO stock_res (bg_year,beg_id,item_id,res_amt,res_status) VALUES (?,?,?,?,'R')",
        [year, id, line.materialId, line.quantity],
      );
    }
  }
  for (const lineId of remaining) {
    await connection.execute("DELETE FROM stock_res WHERE Id_stockRes = ?", [lineId]);
  }
  return { status: "saved", id, number, year };
}

export async function saveRequest(input: RequestInput, session: WarehouseSession): Promise<Result> {
  if (session.role !== "admin" && (!session.departmentId || session.departmentId === "0")) {
    return { status: "denied" };
  }

  const connection = await getStockPool().getConnection();
  try {
    await connection.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await connection.beginTransaction();
    const result = await writeRequest(connection, input, session);
    if (result.status === "saved") await connection.commit();
    else await connection.rollback();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      connection.destroy();
    }
    throw error;
  } finally {
    connection.release();
  }
}

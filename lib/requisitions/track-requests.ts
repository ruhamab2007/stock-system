import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";
import type { WarehouseSession } from "../warehouse-account/session";
import { readRequestMaterialNames } from "./material-names";
import { groups, openStatuses, type RequestGroup, type RequestStatus } from "./status";

type TrackedRequest = {
  id: number; number: string; year: string; date: string; subject: string; remarks: string;
  department: string | null; requester: string; status: RequestStatus; revision: number;
};
const columns = `b.beg_id AS id, b.beg_no AS number, b.bg_year AS year, b.beg_date AS date,
  b.detail AS subject, b.remark AS remarks, s.subdept_name AS department, b.beg_staff AS requester,
  b.status, b.request_revision AS revision`;
const base = "FROM beg_pasadu b LEFT JOIN sub_dept s ON s.subdept_id = b.subdept_id";
const departmentScope = "(s.dept_id = ? AND s.dept_id NOT IN ('','0'))";
const trackingScope = `(? = 1 OR ${departmentScope})`;
export type RequestHistoryScope = "visible" | "personal" | "department";

function historyScope(session: WarehouseSession, history: RequestHistoryScope) {
  if (session.role !== "admin" || history === "personal") {
    return { condition: "b.beg_staff = ?", parameters: [session.staffId] };
  }
  if (history === "visible") {
    return { condition: trackingScope, parameters: [1, session.departmentId] };
  }
  return { condition: departmentScope, parameters: [session.departmentId] };
}

export async function listRequestHistory(session: WarehouseSession, history: RequestHistoryScope, query: string, requestedPage: number, pageSize: number, group: RequestGroup, year?: string, issuedMaterial?: number) {
  const { condition, parameters } = historyScope(session, history);
  const term = `%${query.replace(/[!%_]/g, "!$&")}%`;
  const materialFilter = issuedMaterial === undefined ? "" : ` AND b.status = 'F'
    AND EXISTS (SELECT 1 FROM stock_dec d WHERE d.beg_id = b.beg_id AND d.item_id = ?)`;
  const filter = `${base} WHERE ${condition}
     AND (? = '' OR b.beg_no LIKE ? ESCAPE '!' OR b.detail LIKE ? ESCAPE '!'
       OR EXISTS (SELECT 1 FROM stock_res m JOIN item mi ON mi.item_id = m.item_id
         WHERE m.beg_id = b.beg_id AND mi.item_name LIKE ? ESCAPE '!')
       OR CONCAT(b.beg_no, '/', b.bg_year) LIKE ? ESCAPE '!'
       OR (CHAR_LENGTH(b.bg_year) = 2 AND CONCAT(b.beg_no, '/25', b.bg_year) LIKE ? ESCAPE '!'))${year ? " AND b.bg_year IN (?, ?)" : ""}${materialFilter}`;
  const bindings = [...parameters, query, term, term, term, term, term, ...(year ? [year, year.slice(2)] : []),
    ...(issuedMaterial === undefined ? [] : [issuedMaterial])];
  const pool = getStockPool();
  const [[counts], [yearRows], [issuedMaterials]] = await Promise.all([
    pool.execute<(RowDataPacket & { status: string; total: number })[]>(
      `SELECT b.status, COUNT(*) AS total ${filter} GROUP BY b.status`, bindings,
    ),
    pool.execute<(RowDataPacket & { year: string })[]>(
      `SELECT DISTINCT CAST(b.bg_year AS CHAR) AS year ${base} WHERE ${condition} AND b.bg_year IS NOT NULL`,
      parameters,
    ),
    pool.execute<(RowDataPacket & { id: number; name: string | null })[]>(
      `SELECT DISTINCT d.item_id AS id, i.item_name AS name ${base}
       JOIN stock_dec d ON d.beg_id = b.beg_id LEFT JOIN item i ON i.item_id = d.item_id
       WHERE ${condition} AND b.status = 'F' AND d.item_id > 0 ORDER BY name, id`,
      parameters,
    ),
  ]);
  const years = [...new Set(yearRows.map(({ year }) => year.replace(/^\d{2}$/, "25$&"))
    .filter((value) => /^25\d{2}$/.test(value)))].sort().reverse();
  const countFor = (included: readonly string[]) => counts.reduce((total, row) =>
    total + (included.includes(row.status) ? Number(row.total) : 0), 0);
  const totals = {
    open: countFor(groups.open.statuses),
    done: countFor(groups.done.statuses),
  };
  const statuses = groups[group].statuses;
  const statusFilter = ` AND b.status IN (${statuses.map(() => "?").join(",")})`;
  const total = totals[group];
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
  const [rows] = await pool.execute<(RowDataPacket & TrackedRequest)[]>(
    `SELECT ${columns} ${filter}${statusFilter} ORDER BY b.beg_date DESC, b.beg_id DESC LIMIT ? OFFSET ?`,
    [...bindings, ...statuses, pageSize, (page - 1) * pageSize],
  );
  const materials = await readRequestMaterialNames(rows.map(({ id }) => id));
  return { rows: rows.map((row) => ({ ...row, materials: materials.get(row.id) ?? [] })), total, page, totals, years, issuedMaterials };
}

export async function readTrackedRequest(id: number, session: WarehouseSession, history: RequestHistoryScope = "visible") {
  const pool = getStockPool();
  const { condition, parameters } = historyScope(session, history);
  const [headers] = await pool.execute<(RowDataPacket & TrackedRequest)[]>(
    `SELECT ${columns} ${base} WHERE b.beg_id = ? AND ${condition}`,
    [id, ...parameters],
  );
  const header = headers[0];
  if (!header) return undefined;
  const [lines] = await pool.execute<(RowDataPacket & { id: number; name: string | null; quantity: number; unit: string | null })[]>(
    `SELECT r.item_id AS id, i.item_name AS name, r.res_amt AS quantity, i.unit
     FROM stock_res r LEFT JOIN item i ON r.item_id = i.item_id
     WHERE r.beg_id = ? ORDER BY r.Id_stockRes`, [id],
  );
  return { header, lines };
}

export async function changeRequestStatus(id: number, revision: number, target: Exclude<RequestStatus, "F">) {
  const connection = await getStockPool().getConnection();
  try {
    await connection.beginTransaction();
    const [[current]] = await connection.execute<(RowDataPacket & { status: RequestStatus; revision: number })[]>(
      "SELECT status, request_revision AS revision FROM beg_pasadu WHERE beg_id = ? FOR UPDATE", [id],
    );
    const [history] = await connection.execute<RowDataPacket[]>(
      "SELECT Id_stockDec FROM stock_dec WHERE beg_id = ? LIMIT 1", [id],
    );
    if (!current || current.revision !== revision || !openStatuses.some((status) => status === current.status) || history.length) {
      await connection.rollback();
      return "stale";
    }
    if (target === current.status) {
      await connection.rollback();
      return "unchanged";
    }
    const [lines] = await connection.execute<(RowDataPacket & { status: string })[]>(
      "SELECT res_status AS status FROM stock_res WHERE beg_id = ? FOR UPDATE", [id],
    );
    if ((target === "P" || target === "R") && !lines.some(({ status }) => status !== "C" && status !== "F")) {
      await connection.rollback();
      return "empty";
    }
    if (lines.some(({ status }) => status === "F")) {
      await connection.rollback();
      return "stale";
    }
    const [engines] = await connection.execute<(RowDataPacket & { engine: string })[]>(
      `SELECT ENGINE AS engine FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN ('beg_pasadu','stock_res','stock_dec')`,
    );
    if (engines.length !== 3 || engines.some(({ engine }) => engine !== "InnoDB")) {
      throw new Error("Transactional stock migration is required.");
    }
    if (target === "C") {
      await connection.execute("UPDATE stock_res SET res_status = 'C' WHERE beg_id = ?", [id]);
    }
    await connection.execute(
      "UPDATE beg_pasadu SET status = ?, request_revision = request_revision + 1 WHERE beg_id = ?",
      [target, id],
    );
    await connection.commit();
    return "saved";
  } catch (error) {
    try { await connection.rollback(); } catch { connection.destroy(); }
    throw error;
  } finally {
    connection.release();
  }
}

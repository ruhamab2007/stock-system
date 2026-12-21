import type { RowDataPacket } from "mysql2/promise";
import { getStaffPool } from "./staff-database";
import { getStockPool } from "./stock-database";
import { materialsLine } from "../requisitions/material-summary";
import { readRequestMaterialNames } from "../requisitions/material-names";
import { historyScopeCondition, type HistoryScope } from "./history-scope";

type PendingRequisition = {
  id: number;
  number: string;
  fiscalYear: string;
  materials: string;
  status: "P" | "R";
};

type StockLot = {
  id: number;
  receivedAt: string;
  remainingQuantity: number;
  unitPrice: number;
};

type RequisitionLine = {
  id: number;
  status: string;
  materialId: number;
  materialName: string | null;
  unit: string | null;
  requestedQuantity: number;
  stockQuantity: number | null;
  lots: StockLot[];
};

type RequisitionDetails = Omit<PendingRequisition, "status" | "materials"> & {
  status: PendingRequisition["status"] | "F";
  requestedAt: string;
  requesterId: string;
  requesterName: string | null;
  departmentId: string;
  departmentName: string | null;
  remarks: string;
  lines: RequisitionLine[];
};

type PendingRow = RowDataPacket & Omit<PendingRequisition, "materials">;

type DetailRow = RowDataPacket & Omit<PendingRequisition, "status" | "materials"> & Pick<RequisitionDetails, "status"> &
  Omit<RequisitionDetails, keyof PendingRequisition | "lines" | "requesterName"> &
  Omit<RequisitionLine, "id" | "status" | "materialId" | "requestedQuantity" | "lots"> & {
    lineId: number | null;
    lineStatus: string | null;
    materialId: number | null;
    requestedQuantity: number | null;
    lotId: number | null;
    receivedAt: string | null;
    remainingQuantity: number | null;
    unitPrice: number | null;
  };

async function readRequesterName(requesterId: string): Promise<string | null> {
  const pool = getStaffPool();
  if (!pool) return null;

  const [rows] = await pool.execute<(RowDataPacket & { name: string })[]>(
    `SELECT TRIM(CONCAT_WS(' ', FNAME_TH, SNAME_TH)) AS name
     FROM STAFF_INFO
     WHERE STAFF_ID = ?
     LIMIT 1`,
    [requesterId],
  );
  return rows[0]?.name || null;
}

const pendingColumns = `
  b.beg_id AS id, b.beg_no AS number, b.bg_year AS fiscalYear,
  b.status
`;

export async function listPendingRequisitions(): Promise<PendingRequisition[]> {
  const [rows] = await getStockPool().execute<PendingRow[]>(
    `SELECT ${pendingColumns}
     FROM beg_pasadu b
     WHERE b.status IN ('P', 'R')
     ORDER BY b.beg_id DESC`,
  );
  const names = await readRequestMaterialNames(rows.map(({ id }) => id));
  return rows.map((row) => ({ ...row, materials: materialsLine(names.get(row.id) ?? []) }));
}

export async function readPendingRequisition(id: number): Promise<RequisitionDetails | null> {
  return readRequisition(id, "pending");
}

export async function readIssuedRequisition(id: number, scope: HistoryScope): Promise<RequisitionDetails | null> {
  return readRequisition(id, "issued", scope);
}

async function readRequisition(id: number, mode: "pending" | "issued", scope?: HistoryScope): Promise<RequisitionDetails | null> {
  if (!Number.isSafeInteger(id) || id < 1) return null;

  const allowed = scope ? historyScopeCondition(scope) : { sql: "", values: [] };
  const [rows] = await getStockPool().execute<DetailRow[]>(
    `SELECT ${pendingColumns},
       b.beg_date AS requestedAt, b.beg_staff AS requesterId,
       b.subdept_id AS departmentId, d.subdept_name AS departmentName,
       b.remark AS remarks,
       r.Id_stockRes AS lineId, r.res_status AS lineStatus, r.item_id AS materialId,
       r.res_amt AS requestedQuantity, i.item_name AS materialName,
       i.unit, i.stock_now AS stockQuantity,
       s.Id_stockInc AS lotId, s.ins_date AS receivedAt,
       s.remain_amt AS remainingQuantity, s.price AS unitPrice
     FROM beg_pasadu b
     LEFT JOIN sub_dept d ON d.subdept_id = b.subdept_id
     LEFT JOIN stock_res r ON r.beg_id = b.beg_id
     LEFT JOIN item i ON i.item_id = r.item_id
     LEFT JOIN stock_ins s ON s.item_id = r.item_id AND s.remain_amt > 0
     WHERE b.beg_id = ? AND ${mode === "pending" ? "b.status IN ('P', 'R')" : "b.status = 'F'"}
     ${allowed.sql}
     ORDER BY r.Id_stockRes, s.ins_date, s.Id_stockInc`,
    [id, ...allowed.values],
  );

  const header = rows[0];
  if (!header) return null;

  const lines = new Map<number, RequisitionLine>();
  for (const row of rows) {
    if (row.lineId === null || row.materialId === null || row.requestedQuantity === null) continue;

    let line = lines.get(row.lineId);
    if (!line) {
      line = {
        id: row.lineId,
        status: row.lineStatus ?? "",
        materialId: row.materialId,
        materialName: row.materialName,
        unit: row.unit,
        requestedQuantity: row.requestedQuantity,
        stockQuantity: row.stockQuantity,
        lots: [],
      };
      lines.set(row.lineId, line);
    }

    if (row.lotId !== null && row.receivedAt !== null &&
        row.remainingQuantity !== null && row.unitPrice !== null) {
      line.lots.push({
        id: row.lotId,
        receivedAt: row.receivedAt,
        remainingQuantity: row.remainingQuantity,
        unitPrice: row.unitPrice,
      });
    }
  }

  return {
    id: header.id,
    number: header.number,
    fiscalYear: header.fiscalYear,
    status: header.status,
    requestedAt: header.requestedAt,
    requesterId: header.requesterId,
    requesterName: await readRequesterName(header.requesterId),
    departmentId: header.departmentId,
    departmentName: header.departmentName,
    remarks: header.remarks,
    lines: [...lines.values()],
  };
}

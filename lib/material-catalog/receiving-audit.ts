import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";
import { fiscalDateRange } from "./movement-reports";

type AuditMaterial = { id: number; name: string; stock: number; unit: string | null };
type Movement = { id: number; date: string; quantity: number };
export type ReceiptAuditRow = Movement & {
  price: number; remaining: number; supplier: string | null; receiptId: number | null; documentNumber: string | null;
};
export type IssueAuditRow = Movement & {
  requisition: string | null; requisitionId: number | null; department: string | null; requester: string | null;
};
export type AuditTab = "receipts" | "issues";

export async function listAuditMaterials() {
  const [rows] = await getStockPool().execute<(RowDataPacket & AuditMaterial)[]>(
    "SELECT item_id AS id, item_name AS name, stock_now AS stock, unit FROM item ORDER BY item_name, item_id",
  );
  return rows;
}

/** Counts for both tabs plus one page of the selected tab (the other tab is not read). */
export async function readReceivingAudit(year: number, material: number, tab: AuditTab, requestedPage: number, pageSize: number) {
  const pool = getStockPool();
  const range = fiscalDateRange(year);
  const [[[received]], [[issued]]] = await Promise.all([
    pool.execute<(RowDataPacket & { total: number })[]>(
      "SELECT COUNT(*) AS total FROM stock_ins WHERE item_id = ? AND ins_date >= ? AND ins_date < ?", [material, ...range],
    ),
    pool.execute<(RowDataPacket & { total: number })[]>(
      "SELECT COUNT(*) AS total FROM stock_dec WHERE item_id = ? AND rec_date >= ? AND rec_date < ?", [material, ...range],
    ),
  ]);
  const totals = { receipts: Number(received.total), issues: Number(issued.total) };
  const total = totals[tab];
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
  const offset = (page - 1) * pageSize;
  if (tab === "receipts") {
    const [rows] = await pool.execute<(RowDataPacket & ReceiptAuditRow)[]>(
      `SELECT s.Id_stockInc AS id, s.ins_date AS date, s.inc_amt AS quantity, s.price, s.remain_amt AS remaining,
        c.company_name AS supplier, h.Id_fromPasadu AS receiptId, h.orderNo AS documentNumber
       FROM stock_ins s LEFT JOIN company c ON c.company_id = s.company_id
       LEFT JOIN ins_item h ON h.Id_fromPasadu = s.id_fromPasadu
       WHERE s.item_id = ? AND s.ins_date >= ? AND s.ins_date < ?
       ORDER BY s.ins_date DESC, s.Id_stockInc DESC LIMIT ? OFFSET ?`,
      [material, ...range, pageSize, offset],
    );
    return { totals, page, total, receipts: rows, issues: [] as IssueAuditRow[] };
  }
  const [rows] = await pool.execute<(RowDataPacket & IssueAuditRow)[]>(
    `SELECT d.Id_stockDec AS id, d.rec_date AS date, d.dec_amt AS quantity, b.beg_id AS requisitionId,
      CONCAT(b.beg_no, '/', b.bg_year) AS requisition, u.subdept_name AS department, b.beg_staff AS requester
     FROM stock_dec d LEFT JOIN beg_pasadu b ON b.beg_id = d.beg_id
     LEFT JOIN sub_dept u ON u.subdept_id = b.subdept_id
     WHERE d.item_id = ? AND d.rec_date >= ? AND d.rec_date < ?
     ORDER BY d.rec_date DESC, d.Id_stockDec DESC LIMIT ? OFFSET ?`,
    [material, ...range, pageSize, offset],
  );
  return { totals, page, total, receipts: [] as ReceiptAuditRow[], issues: rows };
}

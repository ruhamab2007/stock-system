import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";
import { fiscalDateRange } from "./movement-reports";

type AuditMaterial = { id: number; name: string; stock: number; unit: string | null };
type Movement = { id: number; date: string; name: string; legacyCode: string | null; quantity: number };
export type ReceiptAuditRow = Movement & { price: number; remaining: number; supplier: string | null; receiptId: number | null; editable: number };
export type IssueAuditRow = Movement & { requisition: string | null; department: string | null; requester: string | null };
export const auditPageSize = 30;

export async function listAuditMaterials() {
  const [rows] = await getStockPool().execute<(RowDataPacket & AuditMaterial)[]>(
    "SELECT item_id AS id, item_name AS name, stock_now AS stock, unit FROM item ORDER BY item_name, item_id",
  );
  return rows;
}

export async function readReceivingAudit(year: number, material: number, receiptPage: number, issuePage: number) {
  const pool = getStockPool();
  const range = fiscalDateRange(year);
  const [[receipts], [issues]] = await Promise.all([
    pool.execute<(RowDataPacket & ReceiptAuditRow)[]>(
      `SELECT s.Id_stockInc AS id, s.ins_date AS date, i.item_name AS name, s.itemPasadu_id AS legacyCode,
        s.inc_amt AS quantity, s.price, s.remain_amt AS remaining, c.company_name AS supplier,
        h.Id_fromPasadu AS receiptId,
        (s.inc_amt = s.remain_amt AND NOT EXISTS (SELECT 1 FROM stock_dec d WHERE d.Id_stockInc = s.Id_stockInc)) AS editable
       FROM stock_ins s JOIN item i ON i.item_id = s.item_id
       LEFT JOIN company c ON c.company_id = s.company_id
       LEFT JOIN ins_item h ON h.Id_fromPasadu = s.id_fromPasadu
       WHERE s.item_id = ? AND s.ins_date >= ? AND s.ins_date < ?
       ORDER BY s.ins_date DESC, s.Id_stockInc DESC LIMIT ? OFFSET ?`,
      [material, ...range, auditPageSize + 1, (receiptPage - 1) * auditPageSize],
    ),
    pool.execute<(RowDataPacket & IssueAuditRow)[]>(
      `SELECT d.Id_stockDec AS id, d.rec_date AS date, i.item_name AS name, s.itemPasadu_id AS legacyCode,
        d.dec_amt AS quantity, CONCAT(b.beg_no, '/', b.bg_year) AS requisition,
        u.subdept_name AS department, b.beg_staff AS requester
       FROM stock_dec d JOIN item i ON i.item_id = d.item_id
       LEFT JOIN stock_ins s ON s.Id_stockInc = d.Id_stockInc
       LEFT JOIN beg_pasadu b ON b.beg_id = d.beg_id
       LEFT JOIN sub_dept u ON u.subdept_id = b.subdept_id
       WHERE d.item_id = ? AND d.rec_date >= ? AND d.rec_date < ?
       ORDER BY d.rec_date DESC, d.Id_stockDec DESC LIMIT ? OFFSET ?`,
      [material, ...range, auditPageSize + 1, (issuePage - 1) * auditPageSize],
    ),
  ]);
  return { receipts, issues };
}

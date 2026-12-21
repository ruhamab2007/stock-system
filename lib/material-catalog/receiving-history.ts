import Decimal from "decimal.js";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";

export type ReceiptSummary = {
  id: number; year: string; number: string; date: string | null; details: string | null;
  department: string; staff: string | null;
};

type Lot = {
  id: number; materialId: number; material: string | null; supplier: string | null;
  quantity: number; remaining: number; price: number; hasHistory: number;
};

type Correction = {
  id: number; lotId: number; staff: string; reason: string; date: string;
  oldQuantity: number; newQuantity: number; oldPrice: number; newPrice: number;
};

const receiptColumns = `Id_fromPasadu AS id, bg_year AS year, orderNo AS number,
  ins_date AS date, detail AS details, dept AS department, ins_staff AS staff`;

export async function findReceipts(query: string, requestedPage: number, pageSize: number, year?: string) {
  const pool = getStockPool();
  const filter = `FROM ins_item
     WHERE (? IS NULL OR bg_year IN (?, ?))
       AND (LOCATE(?, orderNo) OR LOCATE(?, COALESCE(detail, '')) OR LOCATE(?, CAST(Id_fromPasadu AS CHAR)))`;
  const bindings = [year ?? null, year ?? null, year?.slice(-2) ?? null, query, query, query];
  const [[count]] = await pool.execute<(RowDataPacket & { total: number })[]>(`SELECT COUNT(*) AS total ${filter}`, bindings);
  const total = Number(count.total);
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
  const offset = (page - 1) * pageSize;
  const [rows] = await pool.execute<(RowDataPacket & ReceiptSummary)[]>(
    `SELECT ${receiptColumns} ${filter} ORDER BY ins_date DESC, Id_fromPasadu DESC LIMIT ? OFFSET ?`,
    [...bindings, pageSize, offset],
  );
  return { rows, total, page, offset };
}

export async function readReceipt(id: number) {
  const pool = getStockPool();
  const [[headers], [lots], [corrections]] = await Promise.all([
    pool.execute<(RowDataPacket & ReceiptSummary)[]>(
      `SELECT ${receiptColumns} FROM ins_item WHERE Id_fromPasadu = ?`, [id],
    ),
    pool.execute<(RowDataPacket & Lot)[]>(
      `SELECT s.Id_stockInc AS id, s.item_id AS materialId, i.item_name AS material, c.company_name AS supplier,
       s.inc_amt AS quantity, s.remain_amt AS remaining, s.price,
       EXISTS (SELECT 1 FROM stock_dec d WHERE d.Id_stockInc = s.Id_stockInc) AS hasHistory
       FROM stock_ins s LEFT JOIN item i ON i.item_id = s.item_id
       LEFT JOIN company c ON c.company_id = s.company_id
       WHERE s.id_fromPasadu = ? ORDER BY s.Id_stockInc`, [id],
    ),
    pool.execute<(RowDataPacket & Correction)[]>(
      `SELECT a.correction_id AS id, a.lot_id AS lotId, a.staff_id AS staff, a.reason, a.corrected_at AS date,
       a.old_quantity AS oldQuantity, a.new_quantity AS newQuantity, a.old_price AS oldPrice, a.new_price AS newPrice
       FROM stock_receipt_correction a JOIN stock_ins s ON s.Id_stockInc = a.lot_id
       WHERE s.id_fromPasadu = ? ORDER BY a.correction_id DESC`, [id],
    ),
  ]);
  const receipt = headers[0];
  return receipt ? { receipt, lots, corrections } : null;
}

export type CorrectionInput = {
  receiptId: number; lotId: number; staffId: string; reason: string;
  quantity: string; price: string; previousQuantity: string; previousPrice: string;
};
type CorrectionResult = "saved" | "unchanged" | "missing" | "stale" | "issued" | "balance";

async function correctLockedLot(connection: PoolConnection, input: CorrectionInput): Promise<CorrectionResult> {
  const [identities] = await connection.execute<(RowDataPacket & { materialId: number })[]>(
    "SELECT item_id AS materialId FROM stock_ins WHERE Id_stockInc = ? AND id_fromPasadu = ?",
    [input.lotId, input.receiptId],
  );
  const identity = identities[0];
  if (!identity) return "missing";

  // Issuance and receiving also acquire the material lock before the lot lock.
  const [stocks] = await connection.execute<(RowDataPacket & { stock: number })[]>(
    "SELECT stock_now AS stock FROM item WHERE item_id = ? FOR UPDATE", [identity.materialId],
  );
  const [lots] = await connection.execute<(RowDataPacket & Pick<Lot, "quantity" | "remaining" | "price">)[]>(
    `SELECT inc_amt AS quantity, remain_amt AS remaining, price FROM stock_ins
     WHERE Id_stockInc = ? AND id_fromPasadu = ? AND item_id = ? FOR UPDATE`,
    [input.lotId, input.receiptId, identity.materialId],
  );
  const stock = stocks[0];
  const lot = lots[0];
  if (!lot || !stock) return "missing";

  const [history] = await connection.execute<RowDataPacket[]>(
    "SELECT Id_stockDec FROM stock_dec WHERE Id_stockInc = ? LIMIT 1", [input.lotId],
  );
  if (history.length || lot.remaining !== lot.quantity) return "issued";
  if (!new Decimal(lot.quantity).eq(input.previousQuantity) ||
      !new Decimal(lot.price).eq(input.previousPrice)) return "stale";

  const newQuantity = new Decimal(input.quantity);
  const newPrice = new Decimal(input.price);
  if (newQuantity.eq(lot.quantity) && newPrice.eq(lot.price)) return "unchanged";
  const balance = new Decimal(stock.stock).plus(newQuantity).minus(lot.quantity);
  if (balance.isNegative() || !Number.isFinite(balance.toNumber())) return "balance";

  const [engines] = await connection.execute<(RowDataPacket & { engine: string })[]>(
    `SELECT ENGINE AS engine FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME IN ('item', 'stock_ins', 'stock_dec', 'stock_receipt_correction')`,
  );
  if (engines.length !== 4 || engines.some(({ engine }) => engine !== "InnoDB")) {
    throw new Error("Transactional receiving corrections migration is required.");
  }

  await connection.execute(
    "UPDATE stock_ins SET inc_amt = ?, remain_amt = ?, price = ? WHERE Id_stockInc = ?",
    [newQuantity.toString(), newQuantity.toString(), newPrice.toString(), input.lotId],
  );
  await connection.execute("UPDATE item SET stock_now = ? WHERE item_id = ?", [balance.toString(), identity.materialId]);
  await connection.execute(
    `INSERT INTO stock_receipt_correction (lot_id, staff_id, reason, old_quantity, new_quantity, old_price, new_price)
     VALUES (?,?,?,?,?,?,?)`,
    [input.lotId, input.staffId, input.reason, lot.quantity, newQuantity.toString(), lot.price, newPrice.toString()],
  );
  return "saved";
}

export async function correctReceiptLot(input: CorrectionInput): Promise<CorrectionResult> {
  const connection = await getStockPool().getConnection();
  try {
    await connection.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await connection.beginTransaction();
    const result = await correctLockedLot(connection, input);
    if (result === "saved") await connection.commit();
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

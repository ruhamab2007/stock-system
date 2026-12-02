import Decimal from "decimal.js";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";

type Option = { id: number; name: string };
export async function readReceivingOptions() {
  const pool = getStockPool();
  const [[materials], [suppliers]] = await Promise.all([
    pool.execute<(RowDataPacket & Option & { unit: string | null })[]>(
      `SELECT i.item_id AS id, i.item_name AS name, i.unit
       FROM item i JOIN item_type t ON t.type_id = i.type_id
       WHERE i.status = 'Y' AND t.status = 'Y' ORDER BY i.item_name, i.item_id`,
    ),
    pool.execute<(RowDataPacket & Option)[]>(
      `SELECT company_id AS id, company_name AS name FROM company
       WHERE status = 'Y' ORDER BY company_name, company_id`,
    ),
  ]);
  return {
    materials: materials.map(({ id, name, unit }) => ({ id, name, unit })),
    suppliers: suppliers.map(({ id, name }) => ({ id, name })),
  };
}

export type ReceiptInput = {
  requestId: string;
  fiscalYear: string;
  departmentId: string;
  staffId: string;
  documentNumber: string;
  receivedOn: string;
  details: string;
  lines: readonly {
    materialId: number;
    supplierId: number;
    quantity: string;
    price: string;
    sourceItemId: string;
  }[];
};

type ReceiptResult =
  | { status: "saved" | "already-saved"; id: number }
  | { status: "inactive-reference" | "quantity-overflow" | "request-conflict" };

async function findReceipt(connection: PoolConnection, input: ReceiptInput): Promise<ReceiptResult | undefined> {
  const [rows] = await connection.execute<(RowDataPacket & { id: number; staffId: string })[]>(
    "SELECT Id_fromPasadu AS id, ins_staff AS staffId FROM ins_item WHERE receipt_request_id = ?",
    [input.requestId],
  );
  const receipt = rows[0];
  if (!receipt) return undefined;
  return receipt.staffId === input.staffId
    ? { status: "already-saved", id: receipt.id }
    : { status: "request-conflict" };
}

async function saveLockedReceipt(connection: PoolConnection, input: ReceiptInput): Promise<ReceiptResult> {
  const [engines] = await connection.execute<(RowDataPacket & { engine: string })[]>(
    `SELECT ENGINE AS engine FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()
     AND TABLE_NAME IN ('ins_item', 'stock_ins', 'company', 'item')`,
  );
  if (engines.length !== 4 || engines.some(({ engine }) => engine !== "InnoDB")) {
    throw new Error("Transactional receiving migration is required.");
  }

  const existing = await findReceipt(connection, input);
  if (existing) return existing;

  const totals = new Map<number, Decimal>();
  for (const line of input.lines) {
    totals.set(line.materialId, (totals.get(line.materialId) ?? new Decimal(0)).plus(line.quantity));
  }

  const balances = new Map<number, Decimal>();
  for (const id of [...totals.keys()].sort((a, b) => a - b)) {
    const [stocks] = await connection.execute<(RowDataPacket & { stock: number })[]>(
      `SELECT i.stock_now AS stock FROM item i JOIN item_type t ON t.type_id = i.type_id
       WHERE i.item_id = ? AND i.status = 'Y' AND t.status = 'Y' FOR UPDATE`,
      [id],
    );
    const stock = stocks[0];
    if (!stock) return { status: "inactive-reference" };
    const balance = new Decimal(stock.stock).plus(totals.get(id) ?? 0);
    if (!Number.isFinite(balance.toNumber())) return { status: "quantity-overflow" };
    balances.set(id, balance);
  }

  for (const id of [...new Set(input.lines.map(({ supplierId }) => supplierId))].sort((a, b) => a - b)) {
    const [suppliers] = await connection.execute<RowDataPacket[]>(
      "SELECT company_id FROM company WHERE company_id = ? AND status = 'Y' FOR SHARE",
      [id],
    );
    if (suppliers.length !== 1) return { status: "inactive-reference" };
  }

  const [receipt] = await connection.execute<ResultSetHeader>(
    `INSERT INTO ins_item (bg_year, dept, orderNo, ins_date, detail, ins_staff, receipt_request_id)
     VALUES (?,?,?,?,?,?,?)`,
    [input.fiscalYear, input.departmentId, input.documentNumber, input.receivedOn,
      input.details, input.staffId, input.requestId],
  );
  for (const line of input.lines) {
    await connection.execute(
      `INSERT INTO stock_ins (bg_year, ins_date, id_fromPasadu, itemPasadu_id, item_id,
         inc_amt, price, remain_amt, company_id) VALUES (?,?,?,?,?,?,?,?,?)`,
      [input.fiscalYear, input.receivedOn, receipt.insertId, line.sourceItemId, line.materialId,
        line.quantity, line.price, line.quantity, line.supplierId],
    );
  }
  for (const [id, balance] of balances) {
    await connection.execute("UPDATE item SET stock_now = ? WHERE item_id = ?", [balance.toString(), id]);
  }
  return { status: "saved", id: receipt.insertId };
}

export async function receiveStock(input: ReceiptInput): Promise<ReceiptResult> {
  const connection = await getStockPool().getConnection();
  try {
    await connection.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await connection.beginTransaction();
    const receipt = await saveLockedReceipt(connection, input);
    if (receipt.status === "saved") await connection.commit();
    else await connection.rollback();
    return receipt;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      connection.destroy();
      throw error;
    }
    if (error && typeof error === "object" && "code" in error && error.code === "ER_DUP_ENTRY") {
      const existing = await findReceipt(connection, input);
      if (existing) return existing;
    }
    throw error;
  } finally {
    connection.release();
  }
}

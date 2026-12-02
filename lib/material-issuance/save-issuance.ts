import Decimal from "decimal.js";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { getStockPool } from "./stock-database";

export type IssuanceInput = {
  requisitionId: number;
  issuedOn: string;
  recipientId: string;
  lines: readonly { lineId: number; quantity: number }[];
};

export type IssuanceResult =
  | { status: "saved"; requisitionId: number; totalValue: number; requesterId: string; documentNumber: string }
  | { status: "invalid-input" | "not-pending" | "lines-changed" }
  | { status: "insufficient-stock"; materialId: number };

type Requisition = RowDataPacket & { fiscalYear: string; status: string; requesterId: string; number: string };
type RequisitionLine = RowDataPacket & { id: number; materialId: number; status: string };
type Stock = RowDataPacket & { available: number };
type Lot = RowDataPacket & { id: number; available: number; unitPrice: number };
type Allocation = { lineId: number; materialId: number; lot: Lot; quantity: Decimal; value: Decimal };

function isId(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0 && value <= 2_147_483_647;
}

function isIssueDate(value: string): boolean {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function readQuantities(input: IssuanceInput): Map<number, Decimal> | null {
  if (!isId(input.requisitionId) || !isIssueDate(input.issuedOn) ||
      !input.recipientId || input.recipientId !== input.recipientId.trim() ||
      [...input.recipientId].length > 15) return null;

  const quantities = new Map<number, Decimal>();
  let hasPositiveQuantity = false;
  for (const { lineId, quantity } of input.lines) {
    if (!isId(lineId) || quantities.has(lineId) ||
        !Number.isFinite(quantity) || quantity < 0) return null;

    quantities.set(lineId, new Decimal(quantity));
    hasPositiveQuantity ||= quantity > 0;
  }
  return hasPositiveQuantity ? quantities : null;
}

async function requireTransactionalTables(connection: PoolConnection): Promise<void> {
  const [rows] = await connection.execute<(RowDataPacket & { engine: string | null })[]>(
    `SELECT ENGINE AS engine FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN ('beg_pasadu', 'stock_res', 'item', 'stock_ins', 'stock_dec')`,
  );
  if (rows.length !== 5 || rows.some(({ engine }) => engine !== "InnoDB")) {
    throw new Error("Issuance requires the transactional stock migration.");
  }
}

async function saveLocked(
  connection: PoolConnection,
  input: IssuanceInput,
  quantities: Map<number, Decimal>,
): Promise<IssuanceResult> {
  const [headers] = await connection.execute<Requisition[]>(
    `SELECT bg_year AS fiscalYear, status, beg_staff AS requesterId, beg_no AS number
     FROM beg_pasadu WHERE beg_id = ? FOR UPDATE`,
    [input.requisitionId],
  );
  const header = headers[0];
  if (!header || (header.status !== "P" && header.status !== "R")) {
    return { status: "not-pending" };
  }

  const [history] = await connection.execute<RowDataPacket[]>(
    `SELECT Id_stockDec FROM stock_dec WHERE beg_id = ? LIMIT 1`,
    [input.requisitionId],
  );
  if (history.length > 0) return { status: "not-pending" };

  const [lines] = await connection.execute<RequisitionLine[]>(
    `SELECT Id_stockRes AS id, item_id AS materialId, res_status AS status
     FROM stock_res WHERE beg_id = ? ORDER BY Id_stockRes FOR UPDATE`,
    [input.requisitionId],
  );
  const activeLines = lines.filter((line) => line.status !== "C");
  if (activeLines.length !== quantities.size ||
      activeLines.some((line) => line.status === "F" || !quantities.has(line.id))) {
    return { status: "lines-changed" };
  }

  const linesByMaterial = new Map<number, { lineId: number; quantity: Decimal }[]>();
  for (const line of activeLines) {
    const quantity = quantities.get(line.id);
    if (!quantity?.gt(0)) continue;

    const materialLines = linesByMaterial.get(line.materialId) ?? [];
    materialLines.push({ lineId: line.id, quantity });
    linesByMaterial.set(line.materialId, materialLines);
  }

  const stockBalances = new Map<number, Decimal>();
  const lotBalances = new Map<number, Decimal>();
  const allocations: Allocation[] = [];
  let totalValue = new Decimal(0);
  const materialIds = [...linesByMaterial.keys()].sort((left, right) => left - right);

  for (const materialId of materialIds) {
    const [stocks] = await connection.execute<Stock[]>(
      `SELECT stock_now AS available FROM item WHERE item_id = ? FOR UPDATE`,
      [materialId],
    );
    const materialLines = linesByMaterial.get(materialId) ?? [];
    const required = materialLines.reduce((sum, line) => sum.plus(line.quantity), new Decimal(0));
    if (!stocks[0] || required.gt(stocks[0].available)) {
      return { status: "insufficient-stock", materialId };
    }

    const [lots] = await connection.execute<Lot[]>(
      `SELECT Id_stockInc AS id, remain_amt AS available, price AS unitPrice
       FROM stock_ins WHERE item_id = ? AND remain_amt > 0
       ORDER BY ins_date, Id_stockInc FOR UPDATE`,
      [materialId],
    );
    let lotIndex = 0;
    for (const line of materialLines) {
      let remaining = line.quantity;
      while (remaining.gt(0)) {
        const lot = lots[lotIndex];
        if (!lot) return { status: "insufficient-stock", materialId };

        const available = lotBalances.get(lot.id) ?? new Decimal(lot.available);
        const quantity = Decimal.min(remaining, available);
        const value = quantity.times(lot.unitPrice);
        const balance = available.minus(quantity);
        allocations.push({ lineId: line.lineId, materialId, lot, quantity, value });
        lotBalances.set(lot.id, balance);
        remaining = remaining.minus(quantity);
        totalValue = totalValue.plus(value);
        if (balance.isZero()) lotIndex++;
      }
    }
    stockBalances.set(materialId, new Decimal(stocks[0].available).minus(required));
  }

  // The reads above hold metadata locks on all five tables until commit.
  await requireTransactionalTables(connection);

  for (const { lineId, materialId, lot, quantity, value } of allocations) {
    await connection.execute(
      `INSERT INTO stock_dec
         (bg_year, beg_id, item_id, Id_stockInc, dec_amt, dec_price, dec_totprice,
          Id_stockRes, rec_date, rec_staff)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [header.fiscalYear, input.requisitionId, materialId, lot.id, quantity.toString(),
        lot.unitPrice, value.toString(), lineId, input.issuedOn, input.recipientId],
    );
  }
  for (const [id, balance] of lotBalances) {
    await connection.execute(`UPDATE stock_ins SET remain_amt = ? WHERE Id_stockInc = ?`,
      [balance.toString(), id]);
  }
  for (const [id, balance] of stockBalances) {
    await connection.execute(`UPDATE item SET stock_now = ? WHERE item_id = ?`,
      [balance.toString(), id]);
  }
  await connection.execute(
    `UPDATE stock_res SET res_status = 'F' WHERE beg_id = ? AND res_status <> 'C'`,
    [input.requisitionId],
  );
  await connection.execute(
    `UPDATE beg_pasadu SET status = 'F', beg_baht_real = ? WHERE beg_id = ?`,
    [totalValue.toString(), input.requisitionId],
  );
  return {
    status: "saved",
    requisitionId: input.requisitionId,
    totalValue: totalValue.toNumber(),
    requesterId: header.requesterId,
    documentNumber: `${header.number}/${header.fiscalYear}`,
  };
}

export async function saveIssuance(input: IssuanceInput): Promise<IssuanceResult> {
  const quantities = readQuantities(input);
  if (!quantities) return { status: "invalid-input" };

  const connection = await getStockPool().getConnection();
  try {
    await connection.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await connection.beginTransaction();
    const result = await saveLocked(connection, input, quantities);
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

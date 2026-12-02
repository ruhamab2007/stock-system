import Decimal from "decimal.js";
import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";
import { fiscalDateRange } from "./movement-reports";

export type MaterialBalance = {
  id: number; name: string; unit: string | null; stock: number; lots: number;
  received: number; issued: number; threshold: number;
};
export type LotBalance = {
  id: number; receivedOn: string | null; received: number; issued: number; remaining: number; price: number;
};

export async function readMaterialBalances(query: string) {
  const [rows] = await getStockPool().execute<(RowDataPacket & MaterialBalance)[]>(
    `SELECT i.item_id AS id, i.item_name AS name, i.unit, i.stock_now AS stock, i.item_warn AS threshold,
      COALESCE(s.lots,0) AS lots, COALESCE(s.received,0) AS received, COALESCE(d.issued,0) AS issued
     FROM item i
     LEFT JOIN (SELECT item_id, SUM(remain_amt) AS lots, SUM(inc_amt) AS received FROM stock_ins GROUP BY item_id) s
       ON s.item_id = i.item_id
     LEFT JOIN (SELECT item_id, SUM(dec_amt) AS issued FROM stock_dec GROUP BY item_id) d ON d.item_id=i.item_id
     WHERE LOCATE(?,i.item_name) OR LOCATE(?,CAST(i.item_id AS CHAR))
     ORDER BY i.item_name, i.item_id`, [query, query],
  );
  return rows;
}

export async function readLotBalances(id: number) {
  const [rows] = await getStockPool().execute<(RowDataPacket & LotBalance)[]>(
    `SELECT s.Id_stockInc AS id, s.ins_date AS receivedOn, s.inc_amt AS received,
      COALESCE(SUM(d.dec_amt),0) AS issued, s.remain_amt AS remaining, s.price
     FROM stock_ins s LEFT JOIN stock_dec d ON d.Id_stockInc=s.Id_stockInc
     WHERE s.item_id = ?
     GROUP BY s.Id_stockInc, s.ins_date, s.inc_amt, s.remain_amt, s.price
     ORDER BY s.ins_date, s.Id_stockInc`, [id],
  );
  return rows;
}

export async function readFiscalBalance(year: number) {
  const pool = getStockPool();
  const [start, end] = fiscalDateRange(year);
  const [[opening], [[received]], [[issued]]] = await Promise.all([
    pool.execute<(RowDataPacket & { value: number })[]>(
      "SELECT balance_val AS value FROM balance WHERE bg_year = ? LIMIT 2", [String(year).slice(-2)],
    ),
    pool.execute<(RowDataPacket & { value: string })[]>(
      `SELECT COALESCE(SUM(CAST(inc_amt AS DECIMAL(38,8)) * CAST(price AS DECIMAL(38,8))),0) AS value
       FROM stock_ins WHERE ins_date >= ? AND ins_date < ?`, [start, end],
    ),
    pool.execute<(RowDataPacket & { value: string })[]>(
      `SELECT COALESCE(SUM(CAST(dec_totprice AS DECIMAL(38,8))),0) AS value
       FROM stock_dec WHERE rec_date >= ? AND rec_date < ?`, [start, end],
    ),
  ]);
  const openingValue = opening.length === 1 ? opening[0].value : null;
  return {
    opening: openingValue,
    duplicateOpening: opening.length > 1,
    received: Number(received.value),
    issued: Number(issued.value),
    closing: openingValue === null ? null : new Decimal(openingValue).plus(received.value).minus(issued.value).toNumber(),
  };
}

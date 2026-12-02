import Decimal from "decimal.js";
import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";

export type MovementKind = "received" | "issued";
export type MovementRow = {
  id: number; date: string; name: string | null; materialId: number; unit: string | null;
  quantity: number; price: number; value: string; sourceId: number; sourceNumber: string | null;
};

export function fiscalDateRange(year: number): [string, string] {
  return [`${year - 544}-10-01`, `${year - 543}-10-01`];
}

const receivedValue = "CAST(s.inc_amt AS DECIMAL(38,8)) * CAST(s.price AS DECIMAL(38,8))";
const issuedValue = "CAST(d.dec_totprice AS DECIMAL(38,8))";

export async function readMovementRows(kind: MovementKind, year: number, page: number) {
  const sources = kind === "received"
    ? `SELECT s.Id_stockInc AS id, s.ins_date AS date, s.item_id AS materialId, i.item_name AS name, i.unit,
        s.inc_amt AS quantity, s.price, ${receivedValue} AS value,
        s.id_fromPasadu AS sourceId, h.orderNo AS sourceNumber
       FROM stock_ins s LEFT JOIN item i ON i.item_id=s.item_id
       LEFT JOIN ins_item h ON h.Id_fromPasadu=s.id_fromPasadu
       WHERE s.ins_date >= ? AND s.ins_date < ?`
    : `SELECT d.Id_stockDec AS id, d.rec_date AS date, d.item_id AS materialId, i.item_name AS name, i.unit,
        d.dec_amt AS quantity, d.dec_price AS price, ${issuedValue} AS value,
        d.beg_id AS sourceId, CONCAT(b.beg_no,'/',b.bg_year) AS sourceNumber
       FROM stock_dec d LEFT JOIN item i ON i.item_id=d.item_id
       LEFT JOIN beg_pasadu b ON b.beg_id=d.beg_id
       WHERE d.rec_date >= ? AND d.rec_date < ?`;
  const [rows] = await getStockPool().execute<(RowDataPacket & MovementRow)[]>(
    `${sources} ORDER BY date DESC, id DESC LIMIT 51 OFFSET ?`,
    [...fiscalDateRange(year), (page - 1) * 50],
  );
  return { rows: rows.slice(0, 50), hasNext: rows.length > 50 };
}

type TotalsRow = RowDataPacket & { direction: MovementKind; month: string; value: string | null };
const issuedReportValue = `COALESCE(${issuedValue}, CAST(d.dec_amt AS DECIMAL(38,8)) * CAST(d.dec_price AS DECIMAL(38,8)))`;

export async function readMovementSummary(year: number, throughMonth?: string) {
  const pool = getStockPool();
  const range = fiscalDateRange(year);
  const [[opening], [entries]] = await Promise.all([
    pool.execute<(RowDataPacket & { value: number | null })[]>(
      "SELECT balance_val AS value FROM balance WHERE bg_year = ? LIMIT 2", [String(year).slice(-2)],
    ),
    pool.execute<TotalsRow[]>(
      `SELECT 'received' AS direction, DATE_FORMAT(s.ins_date,'%Y-%m') AS month,
        CASE WHEN COUNT(*) = COUNT(${receivedValue}) THEN SUM(${receivedValue}) END AS value
       FROM stock_ins s
       WHERE s.ins_date >= ? AND s.ins_date < ? GROUP BY DATE_FORMAT(s.ins_date,'%Y-%m')
       UNION ALL
       SELECT 'issued', DATE_FORMAT(d.rec_date,'%Y-%m'),
        CASE WHEN COUNT(*) = COUNT(${issuedReportValue}) THEN SUM(${issuedReportValue}) END
       FROM stock_dec d
       WHERE d.rec_date >= ? AND d.rec_date < ? GROUP BY DATE_FORMAT(d.rec_date,'%Y-%m')`,
      [...range, ...range],
    ),
  ]);
  const zero = new Decimal(0);
  const monthly = new Map<string, Record<MovementKind, Decimal | null>>();
  for (const row of entries) {
    if (throughMonth && row.month > throughMonth) continue;
    const month = monthly.get(row.month) ?? { received: zero, issued: zero };
    month[row.direction] = row.value === null ? null : new Decimal(row.value);
    monthly.set(row.month, month);
  }
  const openingValue = opening.length === 1 ? opening[0].value : null;
  let rolling = openingValue === null ? null : new Decimal(openingValue);
  const fiscalMonths = Array.from({ length: 12 }, (_, index) => {
    const monthNumber = (index + 9) % 12 + 1;
    const calendarYear = year - (monthNumber >= 10 ? 544 : 543);
    return `${calendarYear}-${String(monthNumber).padStart(2, "0")}`;
  });
  const months = fiscalMonths.filter((key) => !throughMonth || key <= throughMonth).map((key) => {
    const { received, issued } = monthly.get(key) ?? { received: zero, issued: zero };
    const prior = rolling;
    rolling = rolling && received && issued ? rolling.plus(received).minus(issued) : null;
    return {
      key, opening: prior?.toNumber() ?? null, received: received?.toNumber() ?? null,
      issued: issued?.toNumber() ?? null, closing: rolling?.toNumber() ?? null,
    };
  });
  return {
    opening: openingValue,
    duplicateOpening: opening.length > 1,
    months,
  };
}

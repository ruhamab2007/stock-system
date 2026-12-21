import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";

/** Fiscal-year suffix stored in `beg_pasadu.bg_year` (last two digits of the Buddhist year). */
export const fiscalYearSuffix = (fiscalYear: number | string) => String(fiscalYear).slice(-2);

/**
 * Read-only preview of the number `issueNumber` (save-request.ts) will hand out next: the larger of the
 * counter and the legacy `MAX(beg_no)`, plus one. It takes no lock and does not advance the counter, so a
 * concurrent save can claim it first; the saved request always shows the number actually issued.
 */
export async function readNextRequestNumber(year: string): Promise<string> {
  const pool = getStockPool();
  const [[counter]] = await pool.execute<(RowDataPacket & { lastNumber: number })[]>(
    "SELECT COALESCE(MAX(last_number), 0) AS lastNumber FROM requisition_number WHERE fiscal_year = ?", [year],
  );
  const [[legacy]] = await pool.execute<(RowDataPacket & { lastNumber: number })[]>(
    `SELECT COALESCE(MAX(CAST(beg_no AS UNSIGNED)), 0) AS lastNumber
     FROM beg_pasadu WHERE bg_year = ? AND beg_no REGEXP '^[0-9]{1,10}$'`, [year],
  );
  return String(Math.max(Number(counter.lastNumber), Number(legacy.lastNumber)) + 1);
}

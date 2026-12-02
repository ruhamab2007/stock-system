import type { RowDataPacket } from "mysql2/promise";
import { getStaffPool } from "../material-issuance/staff-database";
import { getStockPool } from "../material-issuance/stock-database";
import type { WarehouseSession } from "../warehouse-account/session";
import { readTrackedRequest } from "./track-requests";

type PrintedIssue = {
  id: number; materialId: number; name: string | null; unit: string | null;
  lotId: number; quantity: number; price: number; value: number; date: string; recipient: string;
};

async function requesterName(id: string): Promise<string> {
  const pool = getStaffPool();
  if (!pool || !id) return id;
  try {
    const [rows] = await pool.execute<(RowDataPacket & { name: string })[]>(
      `SELECT TRIM(CONCAT_WS(' ', FNAME_TH, SNAME_TH)) AS name
       FROM STAFF_INFO WHERE STAFF_ID=? LIMIT 1`, [id],
    );
    return rows[0]?.name || id;
  } catch {
    return id;
  }
}

export async function readPrintDocument(id: number, session: WarehouseSession, issue: boolean) {
  const request = await readTrackedRequest(id, session);
  if (!request || (issue && request.header.status !== "F")) return null;
  const [name, [issued]] = await Promise.all([
    requesterName(request.header.requester),
    issue ? getStockPool().execute<(RowDataPacket & PrintedIssue)[]>(
      `SELECT d.Id_stockDec AS id,d.item_id AS materialId,i.item_name AS name,i.unit,
       d.Id_stockInc AS lotId,d.dec_amt AS quantity,d.dec_price AS price,d.dec_totprice AS value,
       d.rec_date AS date,d.rec_staff AS recipient FROM stock_dec d
       LEFT JOIN item i ON i.item_id=d.item_id WHERE d.beg_id=?
       ORDER BY d.Id_stockRes,d.Id_stockDec`, [id],
    ) : [[]],
  ]);
  if (issue && !issued.length) return null;
  return { ...request, name, issued };
}

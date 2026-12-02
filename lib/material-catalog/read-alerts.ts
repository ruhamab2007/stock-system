import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";

type LowStock = {
  id: number; name: string; category: string | null; unit: string | null;
  stock: number; threshold: number; reserved: number; available: number;
};

export async function readStockAlerts(query: string) {
  const [rows] = await getStockPool().execute<(RowDataPacket & LowStock)[]>(
    `SELECT i.item_id AS id, i.item_name AS name, t.type_name AS category, i.unit,
        i.stock_now AS stock, i.item_warn AS threshold,
        COALESCE(r.reserved,0) AS reserved, i.stock_now - COALESCE(r.reserved,0) AS available
     FROM item i LEFT JOIN item_type t ON i.type_id=t.type_id
     LEFT JOIN (SELECT item_id, SUM(res_amt) AS reserved FROM stock_res
                WHERE res_status IN ('P','R') GROUP BY item_id) r ON r.item_id=i.item_id
     WHERE i.stock_now < i.item_warn AND (i.status = 'Y' OR i.status IS NULL)
       AND (LOCATE(?,i.item_name) OR LOCATE(?,CAST(i.item_id AS CHAR)))
     ORDER BY i.type_id, i.item_name, i.item_id`,
    [query, query],
  );
  return rows;
}

import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";

/** Material names per request (stock_res lines joined to item), in line order. One query for all given ids. */
export async function readRequestMaterialNames(ids: readonly number[]): Promise<Map<number, string[]>> {
  const names = new Map<number, string[]>();
  if (!ids.length) return names;
  const [rows] = await getStockPool().query<(RowDataPacket & { id: number; name: string | null })[]>(
    `SELECT r.beg_id AS id, i.item_name AS name FROM stock_res r
     LEFT JOIN item i ON i.item_id = r.item_id
     WHERE r.beg_id IN (?) ORDER BY r.beg_id, r.Id_stockRes`,
    [[...ids]],
  );
  for (const { id, name } of rows) {
    const trimmed = name?.trim();
    if (trimmed) names.set(id, [...(names.get(id) ?? []), trimmed]);
  }
  return names;
}

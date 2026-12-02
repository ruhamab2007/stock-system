import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";

export type Category = { id: number; name: string; active: number };
export type Material = Category & {
  typeId: number;
  category: string | null;
  unit: string | null;
  threshold: number;
  stock: number;
  misId: string;
  departmental: number;
};

export async function readCatalog() {
  const pool = getStockPool();
  const [[materials], [categories]] = await Promise.all([
    pool.execute<(RowDataPacket & Material)[]>(
      `SELECT i.item_id AS id, i.item_name AS name, i.type_id AS typeId,
        t.type_name AS category, i.unit, i.item_warn AS threshold, i.stock_now AS stock,
        i.mis_id AS misId, i.pay_dept = 'Y' AS departmental, IF(i.status = 'Y', 1, 0) AS active
       FROM item i LEFT JOIN item_type t ON t.type_id = i.type_id
       ORDER BY i.item_id`,
    ),
    pool.execute<(RowDataPacket & Category)[]>(
      `SELECT type_id AS id, type_name AS name, status = 'Y' AS active FROM item_type ORDER BY type_id`,
    ),
  ]);
  return { materials, categories };
}

type CategoryInput = { id: number; name: string; active: boolean };
type MaterialInput = CategoryInput & {
  typeId: number;
  unit: string;
  threshold: number;
  misId: string;
  departmental: boolean;
};

export class DuplicateMaterialError extends Error {}

async function checkMaterialIdentity(connection: PoolConnection, input: Omit<MaterialInput, "id">, id?: number) {
  // Serialize checks for both creates and edits within the target category.
  await connection.execute("SELECT type_id FROM item_type WHERE type_id = ? FOR UPDATE", [input.typeId]);
  const [matches] = await connection.execute<RowDataPacket[]>(
    `SELECT i.item_id FROM item i
     WHERE i.type_id = ? AND TRIM(i.item_name) = ? AND TRIM(i.unit) = ?
       AND NOT EXISTS (
         SELECT 1 FROM item current_item
         WHERE current_item.item_id = ? AND current_item.type_id = i.type_id
           AND TRIM(current_item.item_name) = TRIM(i.item_name) AND TRIM(current_item.unit) = TRIM(i.unit)
       )
     LIMIT 1 FOR SHARE`,
    [input.typeId, input.name, input.unit, id ?? null],
  );
  if (matches.length) throw new DuplicateMaterialError();
}

export async function updateCategory(input: CategoryInput): Promise<boolean> {
  const [result] = await getStockPool().execute<ResultSetHeader>(
    "UPDATE item_type SET type_name = ?, status = ? WHERE type_id = ?",
    [input.name, input.active ? "Y" : "N", input.id],
  );
  return result.affectedRows > 0;
}

export async function createCategory(input: Omit<CategoryInput, "id"> & { requestId: string }): Promise<number> {
  const [result] = await getStockPool().execute<ResultSetHeader>(
    `INSERT INTO item_type (type_name, status, create_request_id) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE type_id = LAST_INSERT_ID(type_id)`,
    [input.name, input.active ? "Y" : "N", input.requestId],
  );
  return result.insertId;
}

export async function updateMaterial(input: MaterialInput): Promise<boolean> {
  const status = input.active ? "Y" : "N";
  const departmental = input.departmental ? "Y" : "N";
  const connection = await getStockPool().getConnection();
  try {
    await connection.beginTransaction();
    await checkMaterialIdentity(connection, input, input.id);
    const [result] = await connection.execute<ResultSetHeader>(
      `UPDATE item i LEFT JOIN item_type t ON t.type_id = ?
       SET i.item_name = ?, i.type_id = ?, i.unit = ?, i.item_warn = ?,
           i.mis_id = ?, i.pay_dept = ?, i.status = ?
       WHERE i.item_id = ? AND
         (t.status = 'Y' OR (i.type_id = ? AND (i.status = 'Y' OR ? = 'N')))`,
      [input.typeId, input.name, input.typeId, input.unit, input.threshold,
        input.misId, departmental, status, input.id, input.typeId, status],
    );
    await connection.commit();
    return result.affectedRows > 0;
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

type NewMaterial = Omit<MaterialInput, "id"> & {
  requestId: string;
  opening: {
    quantity: string;
    fiscalYear: string;
    departmentId: string;
    staffId: string;
    date: string;
  };
};

export async function createMaterial(input: NewMaterial): Promise<number | undefined> {
  const pool = getStockPool();
  const connection = await pool.getConnection();
  const { opening, requestId } = input;
  try {
    await connection.beginTransaction();
    const [[existing]] = await connection.execute<(RowDataPacket & { id: number })[]>(
      "SELECT item_id AS id FROM item WHERE create_request_id = ?", [requestId],
    );
    if (existing) {
      await connection.rollback();
      return existing.id;
    }
    await checkMaterialIdentity(connection, input);
    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO item (item_name, type_id, unit, item_warn, mis_id, pay_dept, status, stock_now, create_request_id)
       SELECT ?, t.type_id, ?, ?, ?, ?, ?, ?, ? FROM item_type t WHERE t.type_id = ? AND t.status = 'Y'`,
      [input.name, input.unit, input.threshold, input.misId, input.departmental ? "Y" : "N",
        input.active ? "Y" : "N", opening.quantity, requestId, input.typeId],
    );
    if (result.affectedRows === 0) {
      await connection.rollback();
      return undefined;
    }

    if (Number(opening.quantity) > 0) {
      const [receipt] = await connection.execute<ResultSetHeader>(
        `INSERT INTO ins_item (bg_year, dept, orderNo, ins_date, detail, ins_staff)
         VALUES (?, ?, ?, ?, 'ยอดเริ่มต้นจากการเพิ่มวัสดุ', ?)`,
        [opening.fiscalYear, opening.departmentId, `INIT-${result.insertId}`, opening.date, opening.staffId],
      );
      // Opening stock has no supplier or purchase cost.
      await connection.execute(
        `INSERT INTO stock_ins (bg_year, ins_date, id_fromPasadu, item_id, inc_amt, remain_amt, price, company_id)
         VALUES (?, ?, ?, ?, ?, ?, 0, 0)`,
        [opening.fiscalYear, opening.date, receipt.insertId, result.insertId, opening.quantity, opening.quantity],
      );
    }
    await connection.commit();
    return result.insertId;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      connection.destroy();
      throw error;
    }
    if (error instanceof DuplicateMaterialError ||
        (error && typeof error === "object" && "code" in error && error.code === "ER_DUP_ENTRY")) {
      const [[existing]] = await connection.execute<(RowDataPacket & { id: number })[]>(
        "SELECT item_id AS id FROM item WHERE create_request_id = ?", [requestId],
      );
      if (existing) return existing.id;
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteMaterial(id: number): Promise<"deleted" | "missing" | "in-use"> {
  const connection = await getStockPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT item_id FROM item WHERE item_id = ? FOR UPDATE", [id],
    );
    if (!rows.length) {
      await connection.commit();
      return "missing";
    }
    const [result] = await connection.execute<ResultSetHeader>(
      `DELETE FROM item WHERE item_id = ? AND stock_now = 0
       AND NOT EXISTS (SELECT 1 FROM stock_res WHERE item_id = ?)
       AND NOT EXISTS (SELECT 1 FROM stock_ins WHERE item_id = ?)
       AND NOT EXISTS (SELECT 1 FROM stock_dec WHERE item_id = ?)`,
      [id, id, id, id],
    );
    await connection.commit();
    return result.affectedRows ? "deleted" : "in-use";
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

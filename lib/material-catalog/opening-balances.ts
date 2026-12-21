import type { RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";

export async function listOpeningBalances() {
  const [rows] = await getStockPool().execute<(RowDataPacket & { year: number; amount: string })[]>(
    `SELECT 2500 + CAST(bg_year AS UNSIGNED) AS year, CAST(balance_val AS CHAR) AS amount
     FROM balance WHERE bg_year REGEXP '^[0-9]{2}$' ORDER BY year DESC`,
  );
  return rows.map(({ year, amount }) => ({ year: Number(year), amount }));
}

export async function writeOpeningBalance(year: string, mode: "add" | "edit" | "delete", amount: string) {
  const connection = await getStockPool().getConnection();
  const yearCode = year.slice(-2);
  const lock = `stock:opening-balance:${yearCode}`;
  try {
    const [[row]] = await connection.execute<(RowDataPacket & { acquired: number })[]>(
      "SELECT GET_LOCK(?, 5) AS acquired", [lock],
    );
    if (row.acquired !== 1) return "busy";
    try {
      const [rows] = await connection.execute<RowDataPacket[]>(
        "SELECT bg_year FROM balance WHERE bg_year = ? LIMIT 2", [yearCode],
      );
      if (rows.length > 1) return "duplicate";
      if (mode === "add") {
        if (rows.length) return "exists";
        await connection.execute("INSERT INTO balance (bg_year, balance_val) VALUES (?, ?)", [yearCode, amount]);
      } else {
        if (!rows.length) return "missing";
        if (mode === "edit") {
          await connection.execute("UPDATE balance SET balance_val = ? WHERE bg_year = ?", [amount, yearCode]);
        } else {
          await connection.execute("DELETE FROM balance WHERE bg_year = ?", [yearCode]);
        }
      }
      return "saved";
    } finally {
      await connection.execute("SELECT RELEASE_LOCK(?)", [lock]);
    }
  } catch (error) {
    connection.destroy();
    throw error;
  } finally {
    connection.release();
  }
}

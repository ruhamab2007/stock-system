import { createPool, type Pool } from "mysql2/promise";

let stockPool: Pool | undefined;

export function getStockPool(): Pool {
  const uri = process.env.STOCK_DATABASE_URL;
  if (!uri) throw new Error("STOCK_DATABASE_URL is required to access stock data.");

  stockPool ??= createPool({ uri, dateStrings: true, charset: "utf8mb4" });
  return stockPool;
}

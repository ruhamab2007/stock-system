import { createPool, type Pool } from "mysql2/promise";
import { resolveDatabaseUrl } from "../database-url";

let staffPool: Pool | undefined;

export function getStaffPool(): Pool | undefined {
  const uri = resolveDatabaseUrl(process.env, "STAFF");
  if (!uri) return undefined;

  const ca = process.env.STAFF_DATABASE_TLS_CA;
  staffPool ??= createPool({
    uri,
    charset: "utf8mb4",
    ...(ca ? { ssl: { ca, minVersion: "TLSv1.2", rejectUnauthorized: true, verifyIdentity: true } } : {}),
  });
  return staffPool;
}

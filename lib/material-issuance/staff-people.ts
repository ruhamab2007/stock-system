import type { RowDataPacket } from "mysql2/promise";
import { getStaffPool } from "./staff-database";

export type StaffPerson = { name: string; uniStaffId: string };

/** One batched lookup (no N+1) of display name + photo id for many STAFF_IDs. Missing/unavailable → empty map. */
export async function readStaffPeople(ids: Iterable<string | null | undefined>): Promise<Map<string, StaffPerson>> {
  const unique = [...new Set([...ids].map((id) => id?.trim()).filter((id): id is string => Boolean(id) && /^\d{1,15}$/.test(id!)))];
  const people = new Map<string, StaffPerson>();
  const pool = getStaffPool();
  if (!pool || !unique.length) return people;
  try {
    const [rows] = await pool.query<(RowDataPacket & { id: string; name: string | null; uniStaffId: string | null })[]>(
      `SELECT CAST(STAFF_ID AS CHAR) AS id, TRIM(CONCAT_WS(' ', FNAME_TH, SNAME_TH)) AS name, UNI_STAFF_ID AS uniStaffId
       FROM STAFF_INFO WHERE STAFF_ID IN (?)`, [unique],
    );
    for (const row of rows) {
      const uni = row.uniStaffId?.trim() ?? "";
      people.set(row.id, { name: row.name || row.id, uniStaffId: /^\d{7}$/.test(uni) ? uni : "" });
    }
  } catch {
    // Photos/names are decoration: fall back to the raw staff id.
  }
  return people;
}

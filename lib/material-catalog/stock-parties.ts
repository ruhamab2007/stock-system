import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getStockPool } from "../material-issuance/stock-database";

export type PartyKind = "supplier" | "subdepartment";
export type PartySummary = { id: number; name: string; active: number; department?: string | null };
export const supplierFields = [
  ["address", "ที่อยู่", 150],
  ["province", "จังหวัด", 25],
  ["postalCode", "รหัสไปรษณีย์", 5],
  ["telephone", "โทรศัพท์", 20],
  ["taxNumber", "เลขประจำตัวผู้เสียภาษี", 20],
  ["bankName", "รหัสหรือชื่อย่อธนาคาร", 10],
  ["bankAccount", "เลขบัญชีธนาคาร", 30],
] as const;
export type SupplierFields = Record<(typeof supplierFields)[number][0], string>;
export type Supplier = PartySummary & Record<keyof SupplierFields, string | null>;
export type Subdepartment = PartySummary & { departmentId: string; referenced: number };
export type Department = { id: string; name: string | null };

export async function listStockParties(kind: PartyKind, query: string): Promise<PartySummary[]> {
  const [rows] = await getStockPool().execute<(RowDataPacket & PartySummary)[]>(
    kind === "supplier"
      ? `SELECT company_id AS id, company_name AS name, status = 'Y' AS active
         FROM company WHERE LOCATE(?, company_name) OR LOCATE(?, CAST(company_id AS CHAR))
         ORDER BY company_name, company_id`
      : `SELECT s.subdept_id AS id, s.subdept_name AS name, s.status = 'Y' AS active,
           COALESCE(d.dept_name_thai, s.dept_id) AS department
         FROM sub_dept s LEFT JOIN dept d ON d.dept_id = s.dept_id
         WHERE LOCATE(?, s.subdept_name) OR LOCATE(?, CAST(s.subdept_id AS CHAR))
         ORDER BY s.subdept_name, s.subdept_id`,
    [query, query],
  );
  return rows;
}

export async function readSupplier(id: number): Promise<Supplier | undefined> {
  const [rows] = await getStockPool().execute<(RowDataPacket & Supplier)[]>(
    `SELECT company_id AS id, company_name AS name, status = 'Y' AS active,
      address, province, zipcode AS postalCode, tel AS telephone, tax_no AS taxNumber,
      bank_name AS bankName, account_no AS bankAccount FROM company WHERE company_id = ?`,
    [id],
  );
  return rows[0];
}

export async function readSubdepartment(id: number): Promise<Subdepartment | undefined> {
  const [rows] = await getStockPool().execute<(RowDataPacket & Subdepartment)[]>(
    `SELECT s.subdept_id AS id, s.subdept_name AS name, s.status = 'Y' AS active, s.dept_id AS departmentId,
      EXISTS (SELECT 1 FROM beg_pasadu b WHERE b.subdept_id = s.subdept_id) AS referenced
      FROM sub_dept s WHERE s.subdept_id = ?`,
    [id],
  );
  return rows[0];
}

export async function listDepartments(): Promise<Department[]> {
  const [rows] = await getStockPool().execute<(RowDataPacket & Department)[]>(
    "SELECT dept_id AS id, dept_name_thai AS name FROM dept ORDER BY dept_name_thai, dept_id",
  );
  return rows;
}

type PartyInput = { id?: number; name: string; status: "Y" | "N" };

export async function saveSupplier(input: PartyInput & SupplierFields): Promise<boolean> {
  const values = [input.name, input.status, input.address, input.province, input.postalCode,
    input.telephone, input.taxNumber, input.bankName, input.bankAccount];
  const [result] = input.id === undefined
    ? await getStockPool().execute<ResultSetHeader>(
      `INSERT INTO company (company_name,status,address,province,zipcode,tel,tax_no,bank_name,account_no)
       VALUES (?,?,?,?,?,?,?,?,?)`, values,
    )
    : await getStockPool().execute<ResultSetHeader>(
      `UPDATE company SET company_name=?, status=?, address=?, province=?, zipcode=?,
       tel=?, tax_no=?, bank_name=?, account_no=? WHERE company_id=?`, [...values, input.id],
    );
  return result.affectedRows > 0;
}

export async function saveSubdepartment(input: PartyInput & { departmentId: string }): Promise<boolean> {
  const pool = getStockPool();
  const [result] = input.id === undefined
    ? await pool.execute<ResultSetHeader>(
      `INSERT INTO sub_dept (subdept_name, dept_id, status)
       SELECT ?, d.dept_id, ? FROM dept d WHERE d.dept_id = ?`,
      [input.name, input.status, input.departmentId],
    )
    : await pool.execute<ResultSetHeader>(
      `UPDATE sub_dept s SET s.subdept_name = ?, s.dept_id = ?, s.status = ?
       WHERE s.subdept_id = ? AND (s.dept_id = ? OR (
         EXISTS (SELECT 1 FROM dept d WHERE d.dept_id = ?)
         AND NOT EXISTS (SELECT 1 FROM beg_pasadu b WHERE b.subdept_id = s.subdept_id)
       ))`,
      [input.name, input.departmentId, input.status, input.id, input.departmentId, input.departmentId],
    );
  return result.affectedRows > 0;
}

export async function deleteSubdepartment(id: number): Promise<"deleted" | "missing" | "referenced"> {
  const connection = await getStockPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT subdept_id FROM sub_dept WHERE subdept_id = ? FOR UPDATE", [id],
    );
    if (!rows.length) {
      await connection.commit();
      return "missing";
    }
    const [result] = await connection.execute<ResultSetHeader>(
      `DELETE FROM sub_dept WHERE subdept_id = ?
       AND NOT EXISTS (SELECT 1 FROM beg_pasadu WHERE subdept_id = ?)`, [id, id],
    );
    await connection.commit();
    return result.affectedRows ? "deleted" : "referenced";
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { deleteSubdepartment, readSubdepartment, readSupplier, saveSubdepartment, saveSupplier, supplierFields, type PartyKind, type SupplierFields } from "@/lib/material-catalog/stock-parties";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import type { CatalogResult } from "../actions";

function field(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function loadStockParty(kind: PartyKind, id: number) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin" ||
      (kind !== "supplier" && kind !== "subdepartment") ||
      !Number.isInteger(id) || id < 1 || id > 2_147_483_647) return null;

  const entry = kind === "supplier" ? await readSupplier(id) : await readSubdepartment(id);
  // Send a plain object over the server action boundary.
  return entry ? { ...entry } : null;
}

export async function removeSubdepartment(id: number): Promise<CatalogResult> {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") {
    return { success: false, message: "คุณไม่มีสิทธิ์ลบหน่วยงานย่อย" };
  }
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) {
    return { success: false, message: "รหัสหน่วยงานย่อยไม่ถูกต้อง" };
  }

  try {
    const result = await deleteSubdepartment(id);
    if (result === "referenced") {
      return { success: false, message: "ลบไม่ได้ เพราะมีใบขอเบิกอ้างถึงหน่วยงานย่อยนี้" };
    }
  } catch {
    return { success: false, message: "ลบหน่วยงานย่อยไม่สำเร็จ กรุณาลองใหม่" };
  }

  revalidatePath("/materials/partners");
  return { success: true, message: "ลบหน่วยงานย่อยสำเร็จ" };
}

export async function saveStockParty(_state: CatalogResult | null, data: FormData): Promise<CatalogResult> {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") {
    return { success: false, message: "คุณไม่มีสิทธิ์จัดการข้อมูลนี้" };
  }

  const kind = field(data, "kind");
  const name = field(data, "name");
  const status = field(data, "status");
  const rawId = field(data, "id");
  const id = rawId ? Number(rawId) : undefined;
  if ((kind !== "supplier" && kind !== "subdepartment") || !name ||
      [...name].length > (kind === "supplier" ? 80 : 40) ||
      (status !== "Y" && status !== "N") ||
      (id !== undefined && (!/^\d{1,10}$/.test(rawId) || id < 1 || id > 2_147_483_647))) {
    return { success: false, message: "ตรวจสอบรหัส ชื่อ และสถานะ" };
  }

  try {
    let saved: boolean;
    if (kind === "supplier") {
      const details: SupplierFields = {
        address: "", province: "", postalCode: "", telephone: "", taxNumber: "", bankName: "", bankAccount: "",
      };
      for (const [key, label, max] of supplierFields) {
        const value = field(data, key);
        if ([...value].length > max) return { success: false, message: `กรุณาตรวจสอบ${label}` };
        details[key] = value;
      }
      if (details.postalCode && !/^\d{5}$/.test(details.postalCode)) {
        return { success: false, message: "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก" };
      }
      saved = await saveSupplier({ id, name, status, ...details });
    } else {
      const departmentId = field(data, "departmentId");
      if (!departmentId || [...departmentId].length > 10) {
        return { success: false, message: "กรุณาเลือกหน่วยงานต้นสังกัด" };
      }
      saved = await saveSubdepartment({ id, name, status, departmentId });
    }
    if (!saved) return {
      success: false,
      message: kind === "supplier" ? "ไม่พบผู้จำหน่ายที่ต้องการแก้ไข" : "ไม่พบหน่วยงาน หรือย้ายสังกัดไม่ได้เพราะมีใบขอเบิกอ้างถึง",
    };
  } catch {
    return { success: false, message: "บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่" };
  }

  revalidatePath("/materials/partners");
  return { success: true, message: "บันทึกข้อมูลสำเร็จ" };
}

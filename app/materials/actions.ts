"use server";

import { revalidatePath } from "next/cache";
import { createCategory, createMaterial, deleteMaterial, DuplicateMaterialError, updateCategory, updateMaterial } from "@/lib/material-catalog/catalog";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";

export type CatalogResult = { success: boolean; message: string; entryId?: number };

const bangkokDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Bangkok" });

function field(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function validId(value: number): boolean {
  return Number.isInteger(value) && value > 0 && value <= 2_147_483_647;
}

export async function removeMaterial(id: number): Promise<CatalogResult> {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") {
    return { success: false, message: "คุณไม่มีสิทธิ์ลบวัสดุ" };
  }
  if (!validId(id)) return { success: false, message: "รหัสวัสดุไม่ถูกต้อง" };

  try {
    const result = await deleteMaterial(id);
    if (result === "missing") return { success: false, message: "ไม่พบวัสดุที่ต้องการลบ" };
    if (result === "in-use") {
      return { success: false, message: "ลบไม่ได้ เพราะวัสดุมียอดคงเหลือหรือมีประวัติขอเบิก รับเข้า หรือจ่ายออก" };
    }
  } catch {
    return { success: false, message: "ลบวัสดุไม่สำเร็จ กรุณาลองใหม่" };
  }

  revalidatePath("/materials");
  return { success: true, message: "ลบวัสดุสำเร็จ" };
}

export async function saveCatalogEntry(_previous: CatalogResult | null, data: FormData): Promise<CatalogResult> {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") {
    return { success: false, message: "คุณไม่มีสิทธิ์จัดการข้อมูลวัสดุ" };
  }

  const kind = field(data, "kind");
  const idText = field(data, "id");
  const id = Number(idText);
  const name = field(data, "name");
  const mode = field(data, "mode");
  const status = field(data, "status");
  const editing = mode === "edit";
  if ((editing && (!/^\d+$/.test(idText) || !validId(id))) ||
      !name || [...name].length > 80 ||
      (kind !== "category" && kind !== "material") ||
      (mode !== "create" && mode !== "edit") || (status !== "Y" && status !== "N")) {
    return { success: false, message: "ตรวจสอบรหัส ชื่อ และสถานะ" };
  }

  const active = status === "Y";
  const requestId = field(data, "requestId");
  if (!editing && !/^[a-f0-9]{32}$/.test(requestId)) {
    return { success: false, message: "กรุณาเปิดฟอร์มใหม่แล้วลองบันทึกอีกครั้ง" };
  }

  let entryId: number | undefined;
  try {
    let saved: boolean;
    if (kind === "category") {
      if (editing) {
        saved = await updateCategory({ id, name, active });
      } else {
        entryId = await createCategory({ name, active, requestId });
        saved = true;
      }
    } else {
      const unit = field(data, "unit");
      const thresholdText = field(data, "threshold");
      const threshold = Number(thresholdText);
      const typeIdText = field(data, "typeId");
      const typeId = Number(typeIdText);
      const misId = field(data, "misId");
      const departmental = field(data, "departmental") === "Y";
      if (!unit || [...unit].length > 20 || !/^\d+$/.test(typeIdText) ||
          !validId(typeId) || !/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(thresholdText) ||
          !Number.isFinite(threshold) || [...misId].length > 7) {
        return { success: false, message: "ตรวจสอบประเภท หน่วยนับ เกณฑ์เตือน และรหัส MIS" };
      }
      const material = { name, active, unit, threshold, typeId, misId, departmental };
      if (editing) {
        saved = await updateMaterial({ ...material, id });
      } else {
        const quantity = field(data, "openingQuantity") || "0";
        const { departmentId, fiscalYear, staffId } = access.session;
        if (!/^\d+(?:\.\d+)?$/.test(quantity) || quantity.length > 32) {
          return { success: false, message: "ตรวจสอบจำนวนเริ่มต้นแล้วลองบันทึกอีกครั้ง" };
        }
        if (Number(quantity) > 0 && (!departmentId || departmentId === "0")) {
          return { success: false, message: "บัญชีนี้ยังไม่มีหน่วยงานสำหรับบันทึกรับวัสดุ" };
        }
        entryId = await createMaterial({
          ...material, requestId,
          opening: { quantity, departmentId, fiscalYear: String(fiscalYear).slice(-2), staffId, date: bangkokDate.format(new Date()) },
        });
        saved = entryId !== undefined;
      }
    }
    if (!saved) return { success: false, message: "ไม่พบรายการที่แก้ไข หรือประเภทที่เลือกปิดใช้งานแล้ว" };
  } catch (error) {
    if (error instanceof DuplicateMaterialError) {
      return { success: false, message: "มีวัสดุชื่อ ประเภท และหน่วยนับเดียวกันอยู่แล้ว กรุณาตรวจสอบรายการเดิม" };
    }
    if (error && typeof error === "object" && "code" in error && error.code === "ER_DUP_ENTRY") {
      return { success: false, message: "รหัสนี้มีอยู่แล้ว กรุณาใช้รหัสอื่น" };
    }
    return { success: false, message: "บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่" };
  }

  revalidatePath("/materials");
  if (kind === "material" && entryId !== undefined) {
    revalidatePath("/materials/receiving/history");
    revalidatePath("/materials/balance");
  }
  if (entryId !== undefined) {
    const label = kind === "category" ? "รหัสประเภทวัสดุ" : "รหัสวัสดุ";
    return { success: true, message: `บันทึกข้อมูลสำเร็จ ${label} ${entryId}`, entryId };
  }
  return { success: true, message: "บันทึกข้อมูลสำเร็จ" };
}

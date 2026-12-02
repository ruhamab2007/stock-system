"use server";

import { revalidatePath } from "next/cache";
import { writeOpeningBalance } from "@/lib/material-catalog/opening-balances";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import type { CatalogResult } from "../actions";

export async function saveOpeningBalance(_state: CatalogResult | null, data: FormData): Promise<CatalogResult> {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") {
    return { success: false, message: "คุณไม่มีสิทธิ์จัดการยอดยกมา" };
  }
  const year = data.get("year");
  const mode = data.get("mode");
  const amount = data.get("amount");
  if (typeof year !== "string" || !/^25\d{2}$/.test(year) ||
      (mode !== "add" && mode !== "edit" && mode !== "delete") ||
      (mode !== "delete" && (typeof amount !== "string" || !/^\d{1,12}(\.\d{1,2})?$/.test(amount)))) {
    return { success: false, message: "ตรวจสอบปีงบประมาณและยอดยกมา (ทศนิยมไม่เกิน 2 ตำแหน่ง)" };
  }

  try {
    const result = await writeOpeningBalance(year, mode, typeof amount === "string" ? amount : "");
    if (result !== "saved") {
      const messages = {
        busy: "กำลังมีการปรับยอดปีนี้ กรุณาลองใหม่",
        duplicate: "พบยอดยกมาซ้ำในปีนี้ กรุณาตรวจสอบข้อมูล",
        exists: "ปีนี้มียอดยกมาแล้ว กรุณาเลือกแก้ไขในตาราง",
        missing: "ไม่พบยอดยกมาของปีนี้",
      };
      return { success: false, message: messages[result] };
    }
  } catch {
    return { success: false, message: "จัดการยอดยกมาไม่สำเร็จ กรุณาลองใหม่" };
  }

  revalidatePath("/materials/balance");
  revalidatePath("/materials/reports");
  return { success: true, message: mode === "delete" ? "ลบยอดยกมาแล้ว" : "บันทึกยอดยกมาแล้ว" };
}

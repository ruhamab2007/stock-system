"use server";

import { revalidatePath } from "next/cache";
import { correctReceiptLot } from "@/lib/material-catalog/receiving-history";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";

export type CorrectionState = { success: boolean; message: string };

function field(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function saveReceiptCorrection(_state: CorrectionState | null, data: FormData): Promise<CorrectionState> {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") {
    return { success: false, message: "คุณไม่มีสิทธิ์แก้ไขรายการรับเข้า" };
  }
  const receiptIdText = field(data, "receiptId");
  const lotIdText = field(data, "lotId");
  const receiptId = Number(receiptIdText);
  const lotId = Number(lotIdText);
  const quantity = field(data, "quantity");
  const price = field(data, "price");
  const previousQuantity = field(data, "previousQuantity");
  const previousPrice = field(data, "previousPrice");
  const reason = field(data, "reason");
  if (![receiptIdText, lotIdText].every((value) => /^\d{1,10}$/.test(value) &&
        Number(value) > 0 && Number(value) <= 2_147_483_647) ||
      ![quantity, price, previousQuantity, previousPrice].every((value) =>
        value.length <= 32 && /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(value) && Number.isFinite(Number(value))) ||
      Number(quantity) <= 0 || Number(price) < 0 || !reason || [...reason].length > 250) {
    return { success: false, message: "ตรวจสอบจำนวนรับ ราคา และเหตุผลการแก้ไข" };
  }

  try {
    const result = await correctReceiptLot({
      receiptId, lotId, staffId: access.session.staffId, quantity, price, previousQuantity, previousPrice, reason,
    });
    switch (result) {
      case "saved":
        revalidatePath("/materials/receiving");
        revalidatePath("/materials/receiving/history");
        revalidatePath("/materials/receiving/history/[id]", "page");
        return { success: true, message: "บันทึกการแก้ไขสำเร็จ" };
      case "unchanged":
        return { success: false, message: "จำนวนและราคายังเหมือนเดิม" };
      case "issued":
        return { success: false, message: "ล็อตนี้เคยจ่ายแล้ว จึงแก้จำนวนหรือราคาไม่ได้" };
      case "balance":
        return { success: false, message: "แก้ไขไม่ได้เพราะยอดคงเหลือหลังแก้ไม่ถูกต้อง" };
      case "stale":
        return { success: false, message: "ข้อมูลล็อตเปลี่ยนแล้ว กรุณาเปิดรายละเอียดใหม่ก่อนแก้ไข" };
      case "missing":
        return { success: false, message: "ไม่พบรายการรับเข้าที่ต้องการแก้ไข" };
    }
  } catch {
    return { success: false, message: "บันทึกการแก้ไขไม่สำเร็จ กรุณาลองใหม่" };
  }
}

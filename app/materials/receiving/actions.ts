"use server";

import { receiveStock, type ReceiptInput } from "@/lib/material-catalog/stock-receiving";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";

export type ReceivingState = { message: string; id?: number };

function text(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readId(value: FormDataEntryValue): number | undefined {
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) return undefined;
  const id = Number(value);
  return id > 0 && id <= 2_147_483_647 ? id : undefined;
}

function readDecimal(value: FormDataEntryValue, positive: boolean): string | undefined {
  if (typeof value !== "string" || value.length > 32 || !/^\d+(?:\.\d+)?$/.test(value)) return undefined;
  return !positive || Number(value) > 0 ? value : undefined;
}

export async function submitStockReceipt(_previous: ReceivingState | null, data: FormData): Promise<ReceivingState> {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") {
    return { message: "คุณไม่มีสิทธิ์รับวัสดุเข้าคลัง" };
  }

  const requestId = text(data, "requestId");
  const documentNumber = text(data, "documentNumber");
  const receivedOn = text(data, "receivedOn");
  const details = text(data, "details");
  const date = new Date(`${receivedOn}T00:00:00Z`);
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(requestId) ||
      !documentNumber || [...documentNumber].length > 15 || [...details].length > 150 ||
      !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(receivedOn) ||
      !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== receivedOn) {
    return { message: "ตรวจสอบเลขที่เอกสาร วันที่รับ และหมายเหตุ" };
  }

  const materials = data.getAll("materialId");
  const suppliers = data.getAll("supplierId");
  const quantities = data.getAll("quantity");
  const prices = data.getAll("price");
  const sourceItems = data.getAll("sourceItemId");
  if (!materials.length || materials.length > 50 ||
      [suppliers, quantities, prices, sourceItems].some((entries) => entries.length !== materials.length)) {
    return { message: "กรุณาตรวจสอบรายการวัสดุในเอกสาร" };
  }
  const lines: ReceiptInput["lines"][number][] = [];
  for (let i = 0; i < materials.length; i++) {
    const materialId = readId(materials[i]);
    const supplierId = readId(suppliers[i]);
    const quantity = readDecimal(quantities[i], true);
    const price = readDecimal(prices[i], false);
    const source = sourceItems[i];
    if (!materialId || !supplierId || !quantity || !price ||
        typeof source !== "string" || [...source.trim()].length > 15) {
      return { message: `ตรวจสอบวัสดุ ผู้จำหน่าย จำนวน และราคาของรายการที่ ${i + 1}` };
    }
    lines.push({ materialId, supplierId, quantity, price, sourceItemId: source.trim() });
  }

  const { fiscalYear, departmentId, staffId } = access.session;
  if (!departmentId || departmentId === "0") return { message: "บัญชีนี้ยังไม่มีหน่วยงานสำหรับบันทึกรับวัสดุ" };

  try {
    const result = await receiveStock({
      requestId, documentNumber, receivedOn, details, lines,
      fiscalYear: String(fiscalYear).slice(-2), departmentId, staffId,
    });
    switch (result.status) {
      case "saved":
        return { id: result.id, message: "บันทึกรับวัสดุสำเร็จ" };
      case "already-saved":
        return { id: result.id, message: "เอกสารนี้บันทึกรับไว้แล้ว" };
      case "inactive-reference":
        return { message: "วัสดุ ประเภท หรือผู้จำหน่ายปิดใช้งานแล้ว กรุณาตรวจสอบข้อมูลล่าสุด" };
      case "quantity-overflow":
        return { message: "จำนวนรับทำให้ยอดคงเหลือเกินช่วงที่ฐานข้อมูลรองรับ" };
      case "request-conflict":
        return { message: "คำขอนี้ถูกใช้แล้ว กรุณาเปิดฟอร์มใหม่" };
    }
  } catch {
    return { message: "บันทึกรับวัสดุไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่" };
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { saveRequest, type RequestInput } from "@/lib/requisitions/save-request";

export type RequestState = { message: string; id?: number; number?: string };

function value(data: FormData, name: string): string {
  const input = data.get(name);
  return typeof input === "string" ? input.trim() : "";
}

function positiveId(input: FormDataEntryValue): number | undefined {
  if (typeof input !== "string" || !/^\d{1,10}$/.test(input)) return undefined;
  const id = Number(input);
  return id > 0 && id <= 2_147_483_647 ? id : undefined;
}

export async function submitRequisition(_state: RequestState | null, data: FormData): Promise<RequestState> {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed") return { message: "กรุณาเข้าสู่ระบบใหม่เพื่อบันทึกใบขอเบิก" };

  const idText = value(data, "id");
  const id = idText ? positiveId(idText) : undefined;
  const revisionText = value(data, "revision");
  const revision = Number(revisionText);
  const requester = value(data, "requester");
  const subdepartment = positiveId(value(data, "subdepartment"));
  const date = value(data, "date");
  const subject = value(data, "subject");
  const remarks = value(data, "remarks");
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if ((idText && (!id || !/^\d{1,10}$/.test(revisionText) || revision > 4_294_967_295)) ||
      !/^\d{1,15}$/.test(requester) || !subdepartment || !subject || [...subject].length > 150 ||
      [...remarks].length > 200 || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return { message: "ตรวจสอบผู้ขอเบิก หน่วยงาน วันที่ เรื่อง และหมายเหตุ" };
  }

  const materialIds = data.getAll("materialId");
  const quantities = data.getAll("quantity");
  if (materialIds.length < 1 || materialIds.length > 50 || materialIds.length !== quantities.length) {
    return { message: "กรุณาระบุรายการวัสดุ 1 ถึง 50 รายการ" };
  }
  const lines: RequestInput["lines"] = [];
  const seen = new Set<number>();
  for (let index = 0; index < materialIds.length; index++) {
    const materialId = positiveId(materialIds[index]);
    const rawQuantity = quantities[index];
    const quantity = typeof rawQuantity === "string" && rawQuantity.length <= 32 &&
      /^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(rawQuantity) ? Number(rawQuantity) : NaN;
    if (!materialId || seen.has(materialId) || !Number.isFinite(quantity) || quantity <= 0) {
      return { message: `ตรวจสอบจำนวนและวัสดุรายการที่ ${index + 1} วัสดุแต่ละชนิดต้องระบุเพียงครั้งเดียว` };
    }
    seen.add(materialId);
    lines.push({ materialId, quantity });
  }

  try {
    const result = await saveRequest({ id, revision, requester, subdepartment, date, subject, remarks, lines }, access.session);
    switch (result.status) {
      case "saved":
        // Let the open editor show its result before refreshing a request transferred to another requester.
        if (!id || requester === access.session.staffId) {
          revalidatePath("/requisitions");
          revalidatePath("/requisitions/[id]", "page");
        }
        return { id: result.id, number: `${result.number}/${result.year}`, message: "บันทึกใบขอเบิกสำเร็จ" };
      case "denied":
        return { message: "ไม่พบใบขอเบิกที่คุณมีสิทธิ์แก้ไข" };
      case "stale":
        return { message: "ใบขอเบิกเปลี่ยนสถานะหรือข้อมูลแล้ว กรุณาเปิดใบใหม่ก่อนแก้ไข" };
      case "reference":
        return { message: "ผู้ขอเบิกหรือหน่วยงานที่เลือกไม่สามารถใช้ได้ กรุณาตรวจสอบข้อมูลล่าสุด" };
      case "stock":
        return { message: "วัสดุที่เลือกไม่พร้อมให้เบิก หรือจำนวนที่ขอเกินยอดคงเหลือ" };
    }
  } catch {
    return { message: "บันทึกใบขอเบิกไม่สำเร็จ กรุณาลองใหม่" };
  }
}

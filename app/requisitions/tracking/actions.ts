"use server";

import { revalidatePath } from "next/cache";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { changeRequestStatus } from "@/lib/requisitions/track-requests";

export async function updateRequestStatus(_state: { message: string; success: boolean } | null, data: FormData) {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") {
    return { success: false, message: "คุณไม่มีสิทธิ์เปลี่ยนสถานะใบขอเบิก" };
  }
  const id = data.get("id");
  const revision = data.get("revision");
  const status = data.get("status");
  if (typeof id !== "string" || !/^\d{1,10}$/.test(id) || Number(id) < 1 || Number(id) > 2_147_483_647 ||
      typeof revision !== "string" || !/^\d{1,10}$/.test(revision) || Number(revision) > 4_294_967_295 ||
      (status !== "N" && status !== "P" && status !== "R" && status !== "C")) {
    return { success: false, message: "กรุณาตรวจสอบสถานะที่เลือก" };
  }
  try {
    const result = await changeRequestStatus(Number(id), Number(revision), status);
    if (result === "saved") {
      revalidatePath("/requisitions");
      revalidatePath("/requisitions/[id]", "page");
      revalidatePath("/material-issuance");
      return { success: true, message: "บันทึกสถานะสำเร็จ" };
    }
    return {
      success: false,
      message: result === "empty" ? "กรุณาเพิ่มรายการวัสดุก่อนส่งเข้าคิวจ่าย" :
        result === "unchanged" ? "สถานะยังเหมือนเดิม" : "ใบขอเบิกเปลี่ยนแล้วหรือสิ้นสุดแล้ว กรุณาเปิดดูข้อมูลล่าสุด",
    };
  } catch {
    return { success: false, message: "บันทึกสถานะไม่สำเร็จ กรุณาลองใหม่" };
  }
}

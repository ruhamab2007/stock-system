"use server";

import { saveIssuance } from "@/lib/material-issuance/save-issuance";
import { issuanceEmailEnabled, notifyRequester, type NotificationResult } from "@/lib/material-issuance/notify-requester";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import { readRequester } from "@/lib/requisitions/read-requests";

export type SubmissionResult =
  | { kind: "saved"; message: string; email?: NotificationResult | "skipped" }
  | { kind: "stale" | "stock" | "error"; message: string };

export async function submitIssuance(data: FormData): Promise<SubmissionResult> {
  const access = await readWarehouseAccess();
  if (access.status !== "allowed" || access.session.role !== "admin") {
    return { kind: "error", message: "ไม่สามารถบันทึกได้ กรุณาตรวจสอบสิทธิ์หรือเข้าสู่ระบบใหม่" };
  }

  const requisition = data.get("requisitionId");
  const issuedOn = data.get("issuedAt");
  const recipientId = data.get("recipient");
  const invalid: SubmissionResult = { kind: "error", message: "ตรวจสอบวันที่ ผู้มารับของ และจำนวนจ่ายจริง" };
  if (typeof requisition !== "string" || !/^\d+$/.test(requisition) ||
      typeof issuedOn !== "string" || typeof recipientId !== "string" || !/^\d{1,15}$/.test(recipientId)) return invalid;

  const lines: { lineId: number; quantity: number }[] = [];
  for (const [field, value] of data) {
    const match = /^quantity\[(\d+)\]$/.exec(field);
    if (!match) continue;
    if (typeof value !== "string" || !/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) {
      return invalid;
    }
    lines.push({ lineId: Number(match[1]), quantity: Number(value) });
  }

  try {
    if (!await readRequester(recipientId)) {
      return { kind: "error", message: "ไม่พบผู้มารับของ หรือบัญชีนี้ปิดใช้งานแล้ว" };
    }
    const result = await saveIssuance({
      requisitionId: Number(requisition),
      issuedOn,
      recipientId,
      lines,
    });
    switch (result.status) {
      case "saved":
        return {
          kind: "saved",
          message: "บันทึกการจ่ายวัสดุสำเร็จ",
          email: issuanceEmailEnabled()
            ? data.get("notify") === "yes" ? await notifyRequester(result) : "skipped"
            : undefined,
        };
      case "not-pending":
        return { kind: "stale", message: "ใบขอเบิกนี้ไม่อยู่ในรายการรอจ่ายแล้ว" };
      case "lines-changed":
        return { kind: "stale", message: "รายการในใบขอเบิกเปลี่ยนแล้ว กรุณาตรวจสอบข้อมูลล่าสุดก่อนบันทึก" };
      case "insufficient-stock":
        return { kind: "stock", message: "ยอดวัสดุคงเหลือไม่พอ กรุณาตรวจยอดล่าสุดและปรับจำนวนจ่าย" };
      case "invalid-input":
        return invalid;
    }
  } catch {
    return { kind: "error", message: "บันทึกการจ่ายไม่สำเร็จ กรุณาตรวจสอบสถานะใบขอเบิกแล้วลองใหม่" };
  }
}

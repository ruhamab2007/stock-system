import type { RowDataPacket } from "mysql2/promise";
import { createTransport } from "nodemailer";
import { getStaffPool } from "./staff-database";

export type NotificationResult = "accepted" | "no-address" | "unavailable" | "failed";

export function issuanceEmailEnabled(): boolean {
  return process.env.STOCK_ISSUANCE_EMAIL_ENABLED === "1";
}

function isSingleEmail(value: string): boolean {
  return value.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(value);
}

export async function notifyRequester(issuance: {
  requesterId: string;
  documentNumber: string;
}): Promise<NotificationResult> {
  try {
    const pool = getStaffPool();
    const smtpUrl = process.env.STOCK_SMTP_URL;
    const sender = process.env.STOCK_MAIL_FROM;
    if (!pool || !smtpUrl || !sender || !isSingleEmail(sender)) return "unavailable";

    const smtp = new URL(smtpUrl);
    if (smtp.protocol !== "smtp:" && smtp.protocol !== "smtps:") return "unavailable";

    const [rows] = await pool.execute<(RowDataPacket & { email: string | null })[]>(
      "SELECT EMAIL AS email FROM STAFF_INFO WHERE STAFF_ID = ? LIMIT 1",
      [issuance.requesterId],
    );
    const email = rows[0]?.email?.trim();
    if (!email || !isSingleEmail(email)) return "no-address";

    const secure = smtp.protocol === "smtps:";
    const localPreview = process.env.NODE_ENV === "development" &&
      (smtp.hostname === "localhost" || smtp.hostname === "127.0.0.1") &&
      !smtp.username && !smtp.password;
    const transport = createTransport({
      host: smtp.hostname,
      port: smtp.port ? Number(smtp.port) : secure ? 465 : 587,
      secure,
      requireTLS: !secure && !localPreview,
      auth: smtp.username ? { user: decodeURIComponent(smtp.username), pass: decodeURIComponent(smtp.password) } : undefined,
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 8_000,
      dnsTimeout: 5_000,
      disableFileAccess: true,
      disableUrlAccess: true,
    });

    const result = await transport.sendMail({
      from: { name: "ระบบคลังวัสดุ", address: sender },
      to: { name: "", address: email },
      subject: "แจ้งรับวัสดุตามใบขอเบิก",
      text: `ใบขอเบิกเลขที่ ${issuance.documentNumber} พร้อมให้มารับวัสดุแล้ว กรุณาติดต่อเจ้าหน้าที่คลังวัสดุเพื่อรับของ`,
    });
    return result.accepted.length > 0 ? "accepted" : "failed";
  } catch {
    return "failed";
  }
}

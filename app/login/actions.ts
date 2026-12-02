"use server";

import { redirect } from "next/navigation";
import { verifyWarehouseAccount } from "@/lib/warehouse-account/account";
import { parseFiscalYear } from "@/lib/warehouse-account/fiscal-year";
import { acceptLoginAttempt } from "@/lib/warehouse-account/login-limit";
import { endWarehouseSession, startWarehouseSession } from "@/lib/warehouse-account/session";

export type LoginState = { error: string; login: string; year: string };

export async function signIn(_previous: LoginState | null, data: FormData): Promise<LoginState> {
  const username = data.get("login");
  const password = data.get("password");
  const year = data.get("year");
  const login = typeof username === "string" ? username.trim().slice(0, 100) : "";
  const fiscalYear = typeof year === "string" ? parseFiscalYear(year.trim()) : null;
  const failure = (error: string) => ({ error, login, year: fiscalYear ? String(fiscalYear) : "" });

  if (!login || typeof username !== "string" || username.length > 100 ||
      typeof password !== "string" || password.length === 0 || password.length > 256 || !fiscalYear) {
    return failure("กรุณาตรวจสอบชื่อบัญชี รหัสผ่าน และปีงบประมาณ");
  }
  if (!acceptLoginAttempt(login)) {
    return failure("ลองเข้าสู่ระบบหลายครั้ง กรุณารอสักครู่แล้วลองใหม่");
  }

  try {
    const account = await verifyWarehouseAccount(login, password);
    if (!account) return failure("ชื่อบัญชีหรือรหัสผ่านไม่ถูกต้อง");
    await startWarehouseSession(account, fiscalYear);
  } catch {
    return failure("ระบบเข้าสู่ระบบไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง");
  }

  redirect("/requisitions");
}

export async function signOut(): Promise<void> {
  await endWarehouseSession();
  redirect("/login");
}

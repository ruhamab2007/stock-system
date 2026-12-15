import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { readWarehouseIdentity, type WarehouseAccount } from "./account";

const cookieName = "stock_session";
const lifetimeSeconds = 8 * 60 * 60;

export type WarehouseSession = WarehouseAccount & { fiscalYear: number; expiresAt: number };

function sessionKey(): Buffer {
  const secret = process.env.STOCK_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error("STOCK_SESSION_SECRET is required.");
  return createHash("sha256").update(secret).digest();
}

function openSession(token: string): WarehouseSession | null {
  if (token.length > 3800 || !/^[\w-]+$/.test(token)) return null;
  const value = Buffer.from(token, "base64url");
  if (value.length <= 28) return null;
  const cipher = createDecipheriv("aes-256-gcm", sessionKey(), value.subarray(0, 12));
  cipher.setAuthTag(value.subarray(12, 28));
  const session: WarehouseSession = JSON.parse(Buffer.concat([
    cipher.update(value.subarray(28)), cipher.final(),
  ]).toString("utf8"));
  return Number.isFinite(session.expiresAt) && session.expiresAt > Date.now() ? session : null;
}

export const readWarehouseSession = cache(async (): Promise<WarehouseSession | null> => {
  await connection();
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const session = openSession(token);
    if (session?.authenticatedStaffId === undefined) return session;
    const identity = await readWarehouseIdentity(session.staffId, session.authenticatedStaffId);
    return identity ? { ...session, ...identity } : null;
  } catch {
    return null;
  }
});

export async function startWarehouseSession(account: WarehouseAccount, fiscalYear: number): Promise<void> {
  const expiresAt = Date.now() + lifetimeSeconds * 1000;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sessionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify({ ...account, fiscalYear, expiresAt } satisfies WarehouseSession)),
    cipher.final(),
  ]);
  (await cookies()).set(cookieName, Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url"), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: lifetimeSeconds,
  });
}

export async function endWarehouseSession(): Promise<void> {
  (await cookies()).delete(cookieName);
}

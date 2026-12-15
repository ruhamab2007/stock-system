import { cache } from "react";
import { readWarehouseIdentity } from "./account";
import { readWarehouseSession } from "./session";

export const readWarehouseAccess = cache(async () => {
  const session = await readWarehouseSession();
  if (!session) return { status: "signed-out" } as const;
  // Alternate sessions are already revalidated by readWarehouseSession.
  if (session.authenticatedStaffId !== undefined) return { status: "allowed", session } as const;

  try {
    const identity = await readWarehouseIdentity(session.staffId);
    if (!identity) return { status: "denied" } as const;
    const { role, departmentId } = identity;
    return { status: "allowed", session: { ...session, role, departmentId } } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
});

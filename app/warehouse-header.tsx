import Link from "next/link";
import type { ReactNode } from "react";
import type { WarehouseSession } from "@/lib/warehouse-account/session";
import { signOut } from "./login/actions";

const nameSegmenter = new Intl.Segmenter("th", { granularity: "grapheme" });

function accountInitials(name: string) {
  const words = name.trim().split(/\s+/u).slice(0, 2);
  return words.map((word) => (
    nameSegmenter.segment(word)[Symbol.iterator]().next().value?.segment ?? ""
  )).join("").toUpperCase();
}

export function WarehouseHeader({ session, insideSidebarShell = false, navigation }: {
  session?: WarehouseSession;
  insideSidebarShell?: boolean;
  navigation?: ReactNode;
}) {
  const department = session?.departmentId ? `หน่วยงาน ${session.departmentId}` : "";

  return (
    <header className={`header p-0 warehouse-header d-print-none ${navigation ? "x-topnav warehouse-topnav" : "x-appbar"}`}>
      <div className={navigation ? "container-fluid px-3 px-lg-4" : "container-xxl warehouse-header-inner"}>
        {!insideSidebarShell && <Link href={session ? "/requisitions" : "/"}
          className={navigation ? "x-bar-brand" : "warehouse-brand fw-bold text-decoration-none"}>
          <span className="warehouse-brand-mark" aria-hidden="true">
            <svg width="22" height="22" fill="currentColor">
              <use href={`/red-wyvern-ui-kit/icons/free.svg#cil-${navigation ? "apps" : "layers"}`} />
            </svg>
          </span>
          <span>ระบบคลังวัสดุ</span>
        </Link>}
        {navigation}
        {session && (
          <div className="x-account">
            <span className="avatar x-account-photo bg-primary-subtle text-primary-emphasis fw-semibold" aria-hidden="true">
              {accountInitials(session.name) || (
                <svg width="18" height="18" fill="currentColor">
                  <use href="/red-wyvern-ui-kit/icons/free.svg#cil-user" />
                </svg>
              )}
            </span>
            <div className="x-account-who">
              <Link href="/account" className="x-account-name" title={session.name}>{session.name}</Link>
              {department && <span className="x-account-dept" title={department}>
                {department.length > 25 ? `${department.slice(0, 25)}...` : department}
              </span>}
            </div>
            <form action={signOut}>
              <button type="submit" className={`btn btn-sm warehouse-sign-out ${navigation || insideSidebarShell ? "btn-outline-danger" : "btn-outline-light"}`}
                aria-label="ออกจากระบบ">
                <svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="/red-wyvern-ui-kit/icons/free.svg#cil-account-logout" /></svg>
                <span className={navigation ? "d-none d-sm-inline" : undefined}>ออกจากระบบ</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </header>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import type { WarehouseSession } from "@/lib/warehouse-account/session";
import { AccountPhoto } from "./account-photo";
import { signOut } from "./login/actions";

export function WarehouseHeader({ session, sidebarToggler, navigation }: {
  session?: WarehouseSession & { departmentName?: string; uniStaffId?: string };
  /** Set inside the sidebar shell: renders the `.x-appbar` variant with this menu toggler. */
  sidebarToggler?: ReactNode;
  navigation?: ReactNode;
}) {
  const insideSidebarShell = sidebarToggler !== undefined;
  const department = session?.departmentName || (session?.departmentId ? `หน่วยงาน ${session.departmentId}` : "");

  return (
    <header className={`header header-sticky p-0 warehouse-header d-print-none ${insideSidebarShell ? "x-appbar" : "x-topnav warehouse-topnav"}`}>
      <div className="container-fluid px-3 px-lg-4">
        {sidebarToggler}
        {!insideSidebarShell && <Link href={session ? "/requisitions" : "/"} className="x-bar-brand">
          {/* eslint-disable-next-line @next/next/no-img-element -- static kit logo */}
          <img className="x-bar-brand-mark" src="/red-wyvern-ui-kit/img/logo.svg" alt="" />
          <span className="x-bar-brand-name">ระบบคลังวัสดุ</span>
        </Link>}
        {navigation}
        {session && (
          <div className="x-account">
            <AccountPhoto uniStaffId={session.uniStaffId} />
            <div className="x-account-who">
              <Link href="/account" className="x-account-name" title={session.name}>{session.name}</Link>
              {department && <span className="x-account-dept d-none d-sm-block" title={department}>
                {department.length > 25 ? `${department.slice(0, 25)}...` : department}
              </span>}
            </div>
            <form action={signOut}>
              <button type="submit" className="btn btn-sm btn-outline-danger warehouse-sign-out"
                aria-label="ออกจากระบบ" title="ออกจากระบบ">
                <svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="/red-wyvern-ui-kit/icons/free.svg#cil-account-logout" /></svg>
                <span className="d-none d-sm-inline">ออกจากระบบ</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </header>
  );
}

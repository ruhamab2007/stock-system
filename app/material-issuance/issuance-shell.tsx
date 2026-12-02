import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import type { WarehouseSession } from "@/lib/warehouse-account/session";
import { WarehouseHeader } from "../warehouse-header";
import { WarehouseNavigation } from "./warehouse-navigation";

type MenuItem = { href: string; label: string; title?: string; adminOnly?: boolean };
const pages = {
  materials: { href: "/materials", label: "รายการวัสดุ" },
  categories: { href: "/materials?view=categories", label: "ประเภทวัสดุ", adminOnly: true },
  companies: { href: "/materials/partners", label: "บริษัท", adminOnly: true },
  subdepartments: { href: "/materials/partners?view=subdepartments", label: "หน่วยงานย่อย", adminOnly: true },
  opening: { href: "/materials/balance?view=opening", label: "ยอดยกมา", adminOnly: true },
  requests: { href: "/requisitions", label: "ขอเบิกวัสดุ" },
  issue: { href: "/material-issuance", label: "จ่ายวัสดุ", adminOnly: true },
  receiving: { href: "/materials/receiving", label: "รับเข้าคลัง", adminOnly: true },
  balanceReport: { href: "/materials/reports", label: "รายงานคงเหลือ", adminOnly: true },
} satisfies Record<string, MenuItem>;
type ActivePage = keyof typeof pages;
const menuIcons: Record<ActivePage, string> = {
  materials: "list", categories: "folder",
  companies: "building", subdepartments: "layers", opening: "storage",
  requests: "task", issue: "transfer", receiving: "truck",
  balanceReport: "description",
};

type MenuGroup = { label?: string; collapsible?: boolean; items: ActivePage[] };
const adminMenu: MenuGroup[] = [
  { items: ["requests"] },
  { label: "ข้อมูลพื้นฐาน", collapsible: true, items: ["materials", "categories", "companies", "subdepartments"] },
  { label: "รับ–จ่ายวัสดุ", collapsible: true, items: ["receiving", "issue"] },
  { items: ["opening"] },
  { items: ["balanceReport"] },
];
const userMenu = ["requests", "materials"] as const;

export async function IssuanceShell({ active, children, title, allowMaterialList = false }: {
  active: ActivePage;
  children: ReactNode;
  title?: string;
  allowMaterialList?: boolean;
}) {
  const access = await readWarehouseAccess();
  if (access.status === "signed-out") redirect("/login");
  const current: MenuItem = pages[active];
  const adminOnly = current.adminOnly || (active === "materials" && !allowMaterialList);
  if (access.status !== "allowed" || (adminOnly && access.session.role !== "admin")) {
    return (
      <><WarehouseHeader session={access.status === "allowed" ? access.session : undefined} />
      <main className="container-xxl py-4">
        <h1 className="h4">เข้าใช้งานหน้านี้ไม่ได้</h1>
        <p role="alert">{access.status === "unavailable" ? "ตรวจสอบสิทธิ์ไม่ได้ กรุณาลองใหม่ภายหลัง" : "คุณไม่มีสิทธิ์เข้าถึงหน้านี้"}</p>
        <Link href="/account">กลับหน้าบัญชี</Link>
      </main></>
    );
  }
  return <ShellContent active={active} session={access.session} title={title}>{children}</ShellContent>;
}

function ShellContent({ active, session, title, children }: {
  active: ActivePage;
  session: WarehouseSession;
  children: ReactNode;
  title?: string;
}) {
  const isAdmin = session.role === "admin";
  const current: MenuItem = pages[active];
  const heading = <h1 className="h4 mb-3">
    {title ?? current.title ?? current.label}
  </h1>;
  if (!isAdmin) return <div className="x-topnav-shell min-vh-100">
    <WarehouseHeader session={session} navigation={<nav className="header-nav x-topnav-menu" aria-label="เมนูหลัก">
      {userMenu.map((key) => <div className="nav-item" key={key}>
        <Link href={pages[key].href} className={key === active ? "nav-link active" : "nav-link"}
          aria-current={key === active ? "page" : undefined}>
          <svg width="16" height="16" aria-hidden="true" fill="currentColor">
            <use href={`/red-wyvern-ui-kit/icons/free.svg#cil-${key === "requests" ? "home" : menuIcons[key]}`} />
          </svg>
          {pages[key].label}
        </Link>
      </div>)}
    </nav>} />
    <main className="container-xxl warehouse-content">{heading}{children}</main>
  </div>;
  return (
    <WarehouseNavigation
      header={<WarehouseHeader session={session} insideSidebarShell />}
      sidebar={
        <nav className="sidebar x-sidebar warehouse-menu" aria-label="เมนูหลัก">
          <div className="sidebar-header">
            <Link className="sidebar-brand x-bar-brand" href={pages.requests.href}>
              <Image className="x-bar-brand-mark" src="/red-wyvern-ui-kit/img/logo.svg" alt="" width={36} height={36} />
              <span className="x-bar-brand-name">ระบบคลังวัสดุ</span>
            </Link>
          </div>
          <ul className="sidebar-nav">
            {adminMenu.map(({ label, collapsible, items }) => {
              const links = items.map((key) => (
                  <li className="nav-item" key={key}>
                    <Link className={key === active ? "nav-link active" : "nav-link"}
                      aria-current={key === active ? "page" : undefined} href={pages[key].href}>
                      <svg className="nav-icon" aria-hidden="true" fill="currentColor">
                        <use href={`/red-wyvern-ui-kit/icons/free.svg#cil-${menuIcons[key]}`} />
                      </svg>
                      {key === "materials" ? "วัสดุ" : pages[key].label}
                    </Link>
                  </li>
              ));
              if (collapsible) return (
                <li key={items[0]}>
                  <details className="warehouse-menu-group" open={items.includes(active)}>
                    <summary className="nav-title">
                      {label}
                      <svg className="warehouse-menu-chevron" width="16" height="16" aria-hidden="true" fill="currentColor">
                        <use href="/red-wyvern-ui-kit/icons/free.svg#cil-chevron-bottom" />
                      </svg>
                    </summary>
                    <ul className="warehouse-menu-group-items">{links}</ul>
                  </details>
                </li>
              );
              return (
                <Fragment key={items[0]}>
                  {label && <li className="nav-title">{label}</li>}
                  {links}
                </Fragment>
              );
            })}
          </ul>
        </nav>
      }
    >
      <main className="warehouse-content">
        {heading}
        {children}
      </main>
    </WarehouseNavigation>
  );
}

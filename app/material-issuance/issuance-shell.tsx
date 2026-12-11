import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import { readWarehouseAccess } from "@/lib/warehouse-account/access";
import type { WarehouseSession } from "@/lib/warehouse-account/session";
import { WarehouseHeader } from "../warehouse-header";
import { PageCrumbs, type Crumb } from "./page-crumbs";
import { WarehouseNavGroup, WarehouseNavigation, WarehouseSidebarToggler } from "./warehouse-navigation";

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

type MenuGroup = { label?: string; collapsible?: boolean; icon?: string; items: ActivePage[] };
const adminMenu: MenuGroup[] = [
  { items: ["requests"] },
  { label: "ข้อมูลพื้นฐาน", collapsible: true, icon: "notes", items: ["materials", "categories", "companies", "subdepartments"] },
  { label: "รับ–จ่ายวัสดุ", collapsible: true, icon: "swap-horizontal", items: ["receiving", "issue"] },
  { items: ["opening"] },
  { items: ["balanceReport"] },
];
const userMenu = ["requests", "materials"] as const;

function crumbTrail(active: ActivePage, title: string | undefined, isAdmin: boolean): Crumb[] {
  const home: Crumb = { label: pages.requests.label, href: pages.requests.href };
  const current = pages[active];
  const trail: Crumb[] = active === "requests" ? [] : [home];
  const group = isAdmin ? adminMenu.find(({ items }) => items.includes(active))?.label : undefined;
  if (group) trail.push({ label: group });
  if (title && title !== current.label) trail.push({ label: current.label, href: current.href }, { label: title });
  else trail.push({ label: current.label });
  return trail;
}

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
      <div className="x-topnav-shell min-vh-100">
        <WarehouseHeader session={access.status === "allowed" ? access.session : undefined} />
        <main className="container-xxl warehouse-content">
          <PageCrumbs trail={[{ label: pages.requests.label, href: pages.requests.href }, { label: "เข้าใช้งานไม่ได้" }]} />
          <div className="card">
            <div className="card-body">
              <h1 className="h4 mb-1">เข้าใช้งานหน้านี้ไม่ได้</h1>
              <p className="text-body-secondary" role="alert">{access.status === "unavailable" ? "ตรวจสอบสิทธิ์ไม่ได้ กรุณาลองใหม่ภายหลัง" : "คุณไม่มีสิทธิ์เข้าถึงหน้านี้"}</p>
              <Link className="btn btn-outline-secondary" href="/account">กลับหน้าบัญชี</Link>
            </div>
          </div>
        </main>
      </div>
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
  const heading = <>
    <PageCrumbs trail={crumbTrail(active, title, isAdmin)} />
    <h1 className="h4 mb-3">{title ?? current.title ?? current.label}</h1>
  </>;
  if (!isAdmin) return <div className="x-topnav-shell min-vh-100">
    <WarehouseHeader session={session} navigation={<ul className="header-nav x-topnav-menu" aria-label="เมนูหลัก">
      {userMenu.map((key) => <li className="nav-item" key={key}>
        <Link href={pages[key].href} className={key === active ? "nav-link active" : "nav-link"}
          aria-current={key === active ? "page" : undefined}>
          {pages[key].label}
        </Link>
      </li>)}
    </ul>} />
    <main className="container-xxl warehouse-content">{heading}{children}</main>
  </div>;
  return (
    <WarehouseNavigation
      brand={<Link className="sidebar-brand x-bar-brand" href={pages.requests.href}>
        <Image className="x-bar-brand-mark" src="/red-wyvern-ui-kit/img/logo.svg" alt="" width={36} height={36} />
        <span className="x-bar-brand-name">ระบบคลังวัสดุ</span>
      </Link>}
      header={<WarehouseHeader session={session} sidebarToggler={<WarehouseSidebarToggler />} />}
      menu={<ul className="sidebar-nav">
        {adminMenu.map(({ label, collapsible, icon, items }) => {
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
          if (collapsible && label) return (
            <WarehouseNavGroup key={items[0]} label={label} icon={icon ?? "folder"} defaultOpen={items.includes(active)}>
              {links}
            </WarehouseNavGroup>
          );
          return (
            <Fragment key={items[0]}>
              {label && <li className="nav-title">{label}</li>}
              {links}
            </Fragment>
          );
        })}
      </ul>}
    >
      <main className="container-fluid px-3 px-lg-4 warehouse-content">
        {heading}
        {children}
      </main>
    </WarehouseNavigation>
  );
}

"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const mobileQuery = "(max-width: 991.98px)";

type SidebarToggle = { expanded: boolean; toggle: () => void };
const SidebarToggleContext = createContext<SidebarToggle | null>(null);

/** Red Wyvern sidebar shell: `.sidebar.sidebar-fixed.x-sidebar` + `.wrapper.x-sidebar-shell` (layout-sidebar.html). */
export function WarehouseNavigation({ brand, menu, header, crumbs, children }: {
  brand: ReactNode;
  menu: ReactNode;
  /** Server-rendered header; place `<WarehouseSidebarToggler />` inside it. */
  header: ReactNode;
  /** Navbar-style breadcrumb row, rendered between the header and `.body`. */
  crumbs?: ReactNode;
  children: ReactNode;
}) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggle = () => {
    if (window.matchMedia(mobileQuery).matches) setMobileOpen((open) => !open);
    else setDesktopOpen((open) => !open);
  };
  const sidebarClass = ["sidebar sidebar-fixed x-sidebar d-print-none", mobileOpen && "show", !desktopOpen && "hide"]
    .filter(Boolean).join(" ");

  return (
    <SidebarToggleContext.Provider value={{ expanded: mobileOpen || desktopOpen, toggle }}>
      <nav className={sidebarClass} id="warehouse-menu" aria-label="เมนูหลัก" onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a[href]")) setMobileOpen(false);
      }}>
        <div className="sidebar-header">
          {brand}
          <button className="btn-close btn-close-white d-lg-none" type="button" aria-label="ปิดเมนู"
            onClick={() => setMobileOpen(false)} />
        </div>
        {menu}
      </nav>
      {mobileOpen && <div className="sidebar-backdrop fade show d-lg-none" onClick={() => setMobileOpen(false)} />}
      <div className="wrapper d-flex flex-column min-vh-100 x-sidebar-shell">
        {header}
        {crumbs}
        <div className="body flex-grow-1">{children}</div>
      </div>
    </SidebarToggleContext.Provider>
  );
}

/** Menu toggler for the sidebar shell header; must render inside `WarehouseNavigation`. */
export function WarehouseSidebarToggler() {
  const sidebar = useContext(SidebarToggleContext);
  return (
    <button className="header-toggler" type="button" aria-label="เมนู" aria-controls="warehouse-menu"
      aria-expanded={sidebar?.expanded ?? true} onClick={sidebar?.toggle}>
      <svg className="icon" aria-hidden="true" fill="currentColor">
        <use href="/red-wyvern-ui-kit/icons/free.svg#cil-menu" />
      </svg>
    </button>
  );
}

/** CoreUI `.nav-group` (collapsible sidebar section). */
export function WarehouseNavGroup({ label, icon, defaultOpen, children }: {
  label: string;
  icon: string;
  defaultOpen: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <li className={open ? "nav-group show" : "nav-group"}>
      <button type="button" className="nav-link nav-group-toggle w-100 border-0 bg-transparent"
        aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <svg className="nav-icon" aria-hidden="true" fill="currentColor">
          <use href={`/red-wyvern-ui-kit/icons/free.svg#cil-${icon}`} />
        </svg>
        {label}
      </button>
      <ul className="nav-group-items">{children}</ul>
    </li>
  );
}

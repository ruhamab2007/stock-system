"use client";

import { useState, type ReactNode } from "react";

export function WarehouseNavigation({ sidebar, header, children }: {
  sidebar: ReactNode;
  header: ReactNode;
  children: ReactNode;
}) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="warehouse-navigation" data-desktop-open={desktopOpen} data-mobile-open={mobileOpen}>
      <div className="warehouse-navigation-top">
        <div className="warehouse-menu-controls">
          <button type="button" className="btn warehouse-menu-desktop"
            aria-label="เมนูหลัก" aria-controls="warehouse-menu" aria-expanded={desktopOpen}
            onClick={() => setDesktopOpen((open) => !open)}>
            <MenuIcon />
          </button>
          <button type="button" className="btn warehouse-menu-mobile"
            aria-label="เมนูหลัก" aria-controls="warehouse-menu" aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}>
            <MenuIcon />
          </button>
        </div>
        {header}
      </div>
      <div className="warehouse-navigation-rail" id="warehouse-menu" onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) setMobileOpen(false);
      }}>{sidebar}</div>
      {children}
    </div>
  );
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" fill="currentColor">
      <use href="/red-wyvern-ui-kit/icons/free.svg#cil-menu" />
    </svg>
  );
}

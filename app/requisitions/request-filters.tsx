"use client";

import { useId, useRef, useState, type ReactNode } from "react";

export function RequestFilters({ activeCount, children }: { activeCount: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);

  return (
    <div className="request-filter-disclosure" onKeyDown={(event) => {
      if (event.key !== "Escape" || !open) return;
      setOpen(false);
      toggle.current?.focus();
    }}>
      <button ref={toggle} type="button" className={`btn ${open || activeCount ? "btn-outline-primary" : "btn-outline-secondary"} d-inline-flex align-items-center gap-2 request-filter-toggle`}
        aria-expanded={open} aria-controls={id} onClick={() => setOpen((visible) => !visible)}>
        <svg width="16" height="16" fill="currentColor" aria-hidden="true">
          <use href="/red-wyvern-ui-kit/icons/free.svg#cil-filter" />
        </svg>
        ตัวกรอง
        {activeCount > 0 && <span className="badge rounded-pill text-bg-primary">{activeCount}</span>}
      </button>
      <div id={id} hidden={!open} className="request-filter-flyout">
        <div className="request-filter-panel">{children}</div>
      </div>
    </div>
  );
}

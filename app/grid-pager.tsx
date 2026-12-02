"use client";

import { Fragment, useState } from "react";

export function GridPager({ page, pageSize, total, onPage, onPageSize, maxPageSize, ariaLabel }: {
  maxPageSize?: number;
  ariaLabel: string;
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}) {
  const [sizeInput, setSizeInput] = useState(String(pageSize));
  const last = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, last);
  const start = Math.max(1, Math.min(current - 1, last - 2));
  const pages = [...new Set([1, start, start + 1, start + 2, last].filter((number) => number <= last))];

  function applyPageSize() {
    const size = Number(sizeInput);
    if (!Number.isSafeInteger(size) || size < 1 || (maxPageSize !== undefined && size > maxPageSize)) {
      setSizeInput(String(pageSize));
      return;
    }
    setSizeInput(String(size));
    if (size !== pageSize) onPageSize(size);
  }

  return (
    <div className="x-listfoot material-grid-pager">
      <span className="x-listfoot-info">
        แสดง {total ? (current - 1) * pageSize + 1 : 0}–{Math.min(current * pageSize, total)} จาก {total} รายการ
      </span>
      <form onSubmit={(event) => {
        event.preventDefault();
        applyPageSize();
      }}>
        <label className="x-listfoot-size">
          แสดงหน้าละ
          <input type="number" min={1} max={maxPageSize} step={1} inputMode="numeric" className="form-control form-control-sm"
            value={sizeInput} onChange={(event) => setSizeInput(event.target.value)} onBlur={applyPageSize} />
        </label>
      </form>
      <nav className="x-pager" aria-label={ariaLabel}>
        <button type="button" className={`x-pager-btn${current === 1 ? " is-disabled" : ""}`}
          disabled={current === 1} aria-label="หน้าก่อน" onClick={() => onPage(current - 1)}>‹</button>
        {pages.map((number, index) => (
          <Fragment key={number}>
            {index > 0 && number - pages[index - 1] > 1 && <span className="x-pager-gap" aria-hidden="true">…</span>}
            <button type="button" className={`x-pager-btn${number === current ? " is-active" : ""}`}
              aria-label={`หน้า ${number}`} aria-current={number === current ? "page" : undefined}
              onClick={() => onPage(number)}>{number}</button>
          </Fragment>
        ))}
        <button type="button" className={`x-pager-btn${current === last ? " is-disabled" : ""}`}
          disabled={current === last} aria-label="หน้าถัดไป" onClick={() => onPage(current + 1)}>›</button>
      </nav>
    </div>
  );
}

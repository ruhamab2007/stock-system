import Link from "next/link";
import type { ReactNode } from "react";

/** Search bar for the `.x-grid-head` of a reference-style grid: [extra filters] [search input] [ค้นหา] [clear]. */
export function GridSearch({ action, hidden, id, label, placeholder, query, clearHref, filters, children }: {
  action: string;
  hidden?: Record<string, string>;
  id: string;
  label: string;
  placeholder: string;
  query: string;
  clearHref?: string;
  /** Extra controls placed before the search input (e.g. a category select). */
  filters?: ReactNode;
  /** Trailing action (e.g. the primary "add" button) aligned to the end of the row. */
  children?: ReactNode;
}) {
  return <div className="x-grid-head px-3 py-3 d-flex flex-wrap gap-2 align-items-start">
    <form className="d-flex flex-wrap align-items-center gap-2 flex-grow-1" action={action} method="get" role="search">
      {Object.entries(hidden ?? {}).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      {filters}
      <label className="visually-hidden" htmlFor={id}>{label}</label>
      <div className="input-group request-search-field">
        <span className="input-group-text bg-body" aria-hidden="true">
          <svg width="16" height="16" fill="currentColor"><use href="/red-wyvern-ui-kit/icons/free.svg#cil-search" /></svg>
        </span>
        <input className="form-control" id={id} name="q" type="search" defaultValue={query} maxLength={80} placeholder={placeholder} />
      </div>
      <button type="submit" className="btn btn-outline-secondary">ค้นหา</button>
      {clearHref && <Link href={clearHref} className="btn btn-outline-secondary">ล้างการค้นหา</Link>}
    </form>
    {children}
  </div>;
}

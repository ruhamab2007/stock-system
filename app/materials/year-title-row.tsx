import type { ReactNode } from "react";

/** Page title with the fiscal-year filter right-aligned on the same row (no card). */
export function YearTitleRow({ title, action, hidden, label = "ปีงบประมาณ", name = "year", id, years, selected, allLabel, submitLabel = "แสดง" }: {
  title: string;
  action: string;
  hidden?: Record<string, string>;
  label?: ReactNode;
  name?: string;
  id: string;
  years: number[];
  selected?: number;
  /** Adds an "all years" option (value "") when set. */
  allLabel?: string;
  submitLabel?: string;
}) {
  return <div className="page-title-row">
    <h1 className="warehouse-page-title">{title}</h1>
    <form action={action} method="get" className="d-flex flex-wrap align-items-center gap-2" key={`${selected ?? "all"}`}>
      {Object.entries(hidden ?? {}).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
      <label className="text-body-secondary" htmlFor={id}>{label}</label>
      <select id={id} name={name} className="form-select w-auto" defaultValue={selected ?? ""}>
        {allLabel && <option value="">{allLabel}</option>}
        {years.map((year) => <option key={year} value={year}>{year}</option>)}
      </select>
      <button type="submit" className="btn btn-outline-secondary">{submitLabel}</button>
    </form>
  </div>;
}

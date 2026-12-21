"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClientSideRowModelModule, LocaleModule, RowStyleModule, CellStyleModule, type ColDef, type GetRowIdParams, type ICellRendererParams, type RowClickedEvent, type SuppressKeyboardEventParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";
import { AccountPhoto } from "./account-photo";

/** Shared look of the requisition grid: 46px header, 64px rows, auto height, details button column. */
export const referenceHeaderHeight = 46;
export const referenceRowHeight = 64;
const modules = [ClientSideRowModelModule, LocaleModule, RowStyleModule, CellStyleModule];
const defaults = { flex: 1, sortable: false, resizable: false, suppressMovable: true, suppressHeaderMenuButton: true };

export type ReferenceRow = { id: number | string; href?: string; ariaLabel?: string };
type PersonRow = { personName?: string; personPhotoId?: string };

/** Tab into the link/button inside an action cell instead of skipping it. */
export function focusCellLink({ event }: SuppressKeyboardEventParams) {
  const link = event.target instanceof HTMLElement ? event.target.querySelector("a") : null;
  if (event.key === "Tab" && !event.shiftKey && link) {
    link.focus();
    return true;
  }
  return event.key === "Enter" && event.target instanceof HTMLAnchorElement;
}

/** "ดูรายละเอียด" plain link to a real page (row.href); params: `{ label?: string }`. */
export function DetailsCell({ data, label = "ดูรายละเอียด" }: ICellRendererParams<ReferenceRow> & { label?: string }) {
  return data?.href && <div className="d-flex align-items-center h-100">
    <Link href={data.href} prefetch={false} aria-label={data.ariaLabel ? `${label} ${data.ariaLabel}` : undefined}
      className="btn btn-sm btn-outline-primary">{label}</Link>
  </div>;
}

export const detailsColumn: ColDef = {
  colId: "details", headerName: "", minWidth: 125, maxWidth: 160, cellRenderer: DetailsCell, suppressKeyboardEvent: focusCellLink,
};

/** Staff photo followed by the full name. */
export function PersonCell({ data }: ICellRendererParams<PersonRow>) {
  return data && <div className="d-flex align-items-center gap-2 h-100 min-w-0">
    <AccountPhoto uniStaffId={data.personPhotoId} />
    <span className="text-truncate" title={data.personName}>{data.personName || "—"}</span>
  </div>;
}

const getRowId = ({ data }: GetRowIdParams<{ id: number | string }>) => String(data.id);
const getRowClass = ({ data }: { data?: ReferenceRow }) => data?.href ? "x-row-link" : undefined;

export function ReferenceGrid<T extends ReferenceRow>({ rows, columns, emptyMessage = "ไม่มีรายการ", rowClickable = true }: {
  rows: T[];
  columns: ColDef<T>[];
  emptyMessage?: string;
  rowClickable?: boolean;
}) {
  const router = useRouter();
  const openRow = ({ data, event }: RowClickedEvent<T>) => {
    if (data?.href && !(event?.target instanceof Element && event.target.closest("a, button"))) router.push(data.href);
  };
  return <div className={rows.length ? undefined : "tracking-grid-empty"}>
    <AgGridReact<T> rowData={rows} getRowId={getRowId as never} columnDefs={columns} defaultColDef={defaults}
      modules={modules} theme={issuanceGridTheme} localeText={{ noRowsToShow: emptyMessage }}
      headerHeight={referenceHeaderHeight} rowHeight={referenceRowHeight} domLayout="autoHeight"
      getRowClass={getRowClass} onRowClicked={rowClickable ? openRow : undefined} />
  </div>;
}

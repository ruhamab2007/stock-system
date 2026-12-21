"use client";

import { CellStyleModule, ClientSideRowModelModule, LocaleModule, type ColDef, type GetRowIdParams, type ICellRendererParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";

export type RequestLineRow = {
  id: number;
  order: number;
  name: string;
  quantity: string;
  unit: string;
  disabled: boolean;
};

type Controls = {
  change: (id: number, quantity: string) => void;
  remove: (id: number) => void;
};

type Cell = ICellRendererParams<RequestLineRow, unknown, Controls>;

function QuantityCell({ data, context }: Cell) {
  if (!data) return null;
  return <input className="form-control form-control-sm" type="number" min="0" step="any"
    aria-label={`จำนวนรายการ ${data.order}`} value={data.quantity} disabled={data.disabled}
    onChange={(event) => context.change(data.id, event.target.value)} />;
}

function RemoveCell({ data, context }: Cell) {
  if (!data) return null;
  return <button type="button" className="btn btn-sm btn-ghost-danger request-line-action"
    aria-label={`ลบรายการ ${data.order}`} title="ลบ" disabled={data.disabled}
    onClick={() => context.remove(data.id)}>
    <svg width="18" height="18" fill="currentColor" aria-hidden="true">
      <use href="/red-wyvern-ui-kit/icons/free.svg#cil-trash" />
    </svg>
  </button>;
}

const columns: ColDef<RequestLineRow>[] = [
  { field: "order", headerName: "ลำดับ", minWidth: 72, flex: 1 },
  { field: "name", headerName: "รายการที่ขอเบิก", minWidth: 200, flex: 6 },
  { colId: "quantity", headerName: "จำนวน", minWidth: 100, flex: 1.4, cellRenderer: QuantityCell,
    cellClass: "request-line-control", valueGetter: ({ data }) => data },
  { field: "unit", headerName: "หน่วยนับ", minWidth: 88, flex: 1.4 },
  { colId: "remove", headerName: "ลบ", width: 64, cellRenderer: RemoveCell,
    cellClass: "request-line-control", valueGetter: ({ data }) => data },
];
const defaults: ColDef<RequestLineRow> = {
  sortable: false, resizable: false, suppressMovable: true,
  suppressKeyboardEvent: ({ event }) => {
    if (!(event.target instanceof HTMLElement)) return false;
    const control = event.target.querySelector<HTMLElement>("select:not(:disabled), input:not(:disabled), button:not(:disabled)");
    if (event.key === "Tab" && !event.shiftKey && control) {
      control.focus();
      return true;
    }
    return event.key !== "Tab" && event.target.matches("select, input, button");
  },
};
const modules = [ClientSideRowModelModule, LocaleModule, CellStyleModule];
const localeText = { noRowsToShow: "ไม่พบรายการที่ขอเบิก" };
const getRowId = ({ data }: GetRowIdParams<RequestLineRow>) => String(data.id);

export function RequestLinesGrid({ rows, controls }: { rows: RequestLineRow[]; controls: Controls }) {
  const compact = rows.length <= 6;
  return <div style={compact ? undefined : { height: 340 }}>
    <AgGridReact rowData={rows} columnDefs={columns} defaultColDef={defaults} context={controls}
      modules={modules} theme={issuanceGridTheme} localeText={localeText} getRowId={getRowId}
      domLayout={compact ? "autoHeight" : "normal"} headerHeight={36} />
  </div>;
}

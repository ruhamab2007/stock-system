"use client";

import { ClientSideRowModelModule, LocaleModule, type ColDef, type GetRowIdParams, type ICellRendererParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";
import type { readRequestOptions } from "@/lib/requisitions/read-requests";

export type RequestLineRow = {
  id: number;
  order: number;
  material: string;
  quantity: string;
  unit: string;
  unavailableName?: string;
  disabled: boolean;
};

type Controls = {
  materials: Awaited<ReturnType<typeof readRequestOptions>>["materials"];
  change: (id: number, field: "material" | "quantity", value: string) => void;
  remove: (id: number) => void;
};

type Cell = ICellRendererParams<RequestLineRow, unknown, Controls>;

function MaterialCell({ data, context }: Cell) {
  if (!data) return null;
  return <select className="form-select form-select-sm" aria-label={`วัสดุรายการ ${data.order}`}
    value={data.material} disabled={data.disabled}
    onChange={(event) => context.change(data.id, "material", event.target.value)}>
    <option value="">เลือกวัสดุ</option>
    {context.materials.map(({ id, name, stock, unit }) => <option key={id} value={id}>
      {name} · คงเหลือ {stock} {unit ?? ""}
    </option>)}
    {data.unavailableName && <option value={data.material}>{data.unavailableName} (ไม่พร้อมให้เบิก)</option>}
  </select>;
}

function QuantityCell({ data, context }: Cell) {
  if (!data) return null;
  return <input className="form-control form-control-sm" type="number" min="0" step="any"
    aria-label={`จำนวนรายการ ${data.order}`} value={data.quantity} disabled={data.disabled}
    onChange={(event) => context.change(data.id, "quantity", event.target.value)} />;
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
  { colId: "material", headerName: "รายการที่ขอเบิก", minWidth: 200, flex: 6, cellRenderer: MaterialCell,
    cellClass: "request-line-control", valueGetter: ({ data }) => data },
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
const modules = [ClientSideRowModelModule, LocaleModule];
const localeText = { noRowsToShow: "ไม่มีรายการที่ขอเบิก" };
const getRowId = ({ data }: GetRowIdParams<RequestLineRow>) => String(data.id);

export function RequestLinesGrid({ rows, controls }: { rows: RequestLineRow[]; controls: Controls }) {
  const compact = rows.length <= 6;
  return <div style={compact ? undefined : { height: 340 }}>
    <AgGridReact rowData={rows} columnDefs={columns} defaultColDef={defaults} context={controls}
      modules={modules} theme={issuanceGridTheme} localeText={localeText} getRowId={getRowId}
      domLayout={compact ? "autoHeight" : "normal"} headerHeight={36} />
  </div>;
}

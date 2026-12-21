"use client";

import { CellStyleModule, ClientSideRowModelModule, LocaleModule, type ColDef, type GetRowIdParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";

export type RequestDetailLineRow = {
  id: number;
  order: number;
  name: string;
  quantity: string | number;
  unit: string;
};

/** Thai-grouped number; non-numeric quantities (legacy data) are shown as they are. */
function formatQuantity(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("th-TH") : String(value);
}

const columns: ColDef<RequestDetailLineRow>[] = [
  { field: "order", headerName: "ลำดับ", width: 90, cellClass: "text-body-secondary" },
  { field: "name", headerName: "วัสดุ", flex: 5, minWidth: 200, cellClass: "fw-semibold",
    cellRenderer: ({ value }: { value?: string }) => <span className="text-truncate" title={value}>{value}</span> },
  // cellClass replaces the one that `type: "rightAligned"` brings, so it is repeated here.
  { field: "quantity", headerName: "จำนวน", flex: 1.2, minWidth: 100, type: "rightAligned",
    valueFormatter: ({ value }) => formatQuantity(value), cellClass: ["ag-right-aligned-cell", "fw-semibold"] },
  { field: "unit", headerName: "หน่วยนับ", flex: 1.2, minWidth: 100, valueFormatter: ({ value }) => value || "—" },
];
const defaults: ColDef<RequestDetailLineRow> = { sortable: false, resizable: false, suppressMovable: true, suppressHeaderMenuButton: true };
const modules = [ClientSideRowModelModule, LocaleModule, CellStyleModule];
const localeText = { noRowsToShow: "ใบนี้ไม่มีรายการวัสดุ" };
const getRowId = ({ data }: GetRowIdParams<RequestDetailLineRow>) => String(data.order);

/** Read-only list of the materials on a requisition (kit rule: every tabular section is an AG Grid). */
export function RequestDetailLines({ rows }: { rows: RequestDetailLineRow[] }) {
  return <div className={rows.length ? undefined : "tracking-grid-empty"}>
    <AgGridReact rowData={rows} columnDefs={columns} defaultColDef={defaults} modules={modules}
      theme={issuanceGridTheme} localeText={localeText} getRowId={getRowId}
      domLayout="autoHeight" headerHeight={46} rowHeight={56} />
  </div>;
}

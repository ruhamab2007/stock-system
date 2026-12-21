"use client";

import { CellStyleModule, ClientSideRowModelModule, type ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";

type ReportRow = {
  date: string;
  opening: number | null; received: number | null; issued: number | null; closing: number | null;
};

const money = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const column = (field: Exclude<keyof ReportRow, "date">, headerName: string): ColDef<ReportRow> => ({
  field, headerName, minWidth: 125, type: "rightAligned",
  valueFormatter: ({ value }) => value == null ? "—" : money.format(value),
});
const monthly: ColDef<ReportRow>[] = [
  { field: "date", headerName: "เดือน", minWidth: 150, flex: 2 },
  column("opening", "ยอดยกมา"), column("received", "รับเข้าวัสดุ (+)"),
  column("issued", "เบิกวัสดุ (−)"), { ...column("closing", "ยอดวัสดุคงเหลือ"), minWidth: 150 },
];
const modules = [CellStyleModule, ClientSideRowModelModule];
const defaults = { flex: 1, sortable: false, resizable: false, suppressMovable: true, suppressHeaderMenuButton: true };
const balanceTheme = issuanceGridTheme.withParams({ autoHeightMinBodyHeight: 0 });

export function MovementGrid({ rows }: { rows: ReportRow[] }) {
  return <div>
    <AgGridReact rowData={rows} columnDefs={monthly} modules={modules}
      defaultColDef={defaults} theme={balanceTheme} domLayout="autoHeight"
      headerHeight={46} rowHeight={64} />
  </div>;
}

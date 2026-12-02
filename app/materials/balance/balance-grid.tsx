"use client";

import Link from "next/link";
import { CellStyleModule, ClientSideRowModelModule, type ColDef, type ICellRendererParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";

export type BalanceRow = {
  id: number; name: string; href?: string; unit?: string; stock?: number; lots?: number;
  received: number; issued: number; difference: number; remaining?: number; price?: number;
};
const number = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 8 });
const date = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });
const money = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function MaterialLink({ data }: ICellRendererParams<BalanceRow>) {
  return data?.href ? <Link className="fw-semibold" href={data.href}>{data.name}</Link> : null;
}

function numeric(field: keyof BalanceRow, headerName: string, format = number): ColDef<BalanceRow> {
  return { field, headerName, minWidth: 125, type: "rightAligned", valueFormatter: ({ value }) => format.format(value) };
}
const movement = [numeric("received", "รับสะสม"), numeric("issued", "จ่ายสะสม")];
const materials: ColDef<BalanceRow>[] = [
  { field: "name", headerName: "วัสดุ", minWidth: 175, flex: 2, cellRenderer: MaterialLink,
    suppressKeyboardEvent: ({ event }) => event.target instanceof HTMLAnchorElement && event.key === "Enter" },
  { field: "unit", headerName: "หน่วย", minWidth: 75 },
  numeric("stock", "ยอดวัสดุ"), numeric("lots", "รวมยอดล็อต"), ...movement,
  numeric("difference", "ส่วนต่างยอดล็อต"),
];
const lots: ColDef<BalanceRow>[] = [
  { field: "id", headerName: "ล็อต", minWidth: 90 },
  { field: "name", headerName: "วันที่รับ", minWidth: 135, valueFormatter: ({ value }) => {
    const parsed = new Date(`${value}T00:00:00+07:00`);
    return Number.isNaN(parsed.getTime()) ? "—" : date.format(parsed);
  } },
  ...movement, numeric("remaining", "คงเหลือ"), numeric("price", "ราคา/หน่วย", money),
  numeric("difference", "ส่วนต่างประวัติ"),
];
const modules = [CellStyleModule, ClientSideRowModelModule];
const defaults = { flex: 1, suppressMovable: true, suppressHeaderMenuButton: true };

export function BalanceGrid({ rows, byLot = false }: { rows: BalanceRow[]; byLot?: boolean }) {
  return <div className="x-grid" style={{ height: byLot ? 340 : 470 }}>
    <AgGridReact rowData={rows} columnDefs={byLot ? lots : materials} modules={modules}
      defaultColDef={defaults} theme={issuanceGridTheme} />
  </div>;
}

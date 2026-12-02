"use client";

import Link from "next/link";
import { ClientSideRowModelModule, type ColDef, type ICellRendererParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";

export type ReceiptGridRow = { order: number; number: string; year: string; date: string; details: string; href: string };

function ReceiptLink({ data }: ICellRendererParams<ReceiptGridRow>) {
  return data ? <Link href={data.href} scroll={false} aria-haspopup="dialog" className="fw-semibold">{data.number}</Link> : null;
}

const columns: ColDef<ReceiptGridRow>[] = [
  { field: "order", headerName: "ลำดับ", width: 80, flex: 0 },
  { field: "number", headerName: "เลขที่เอกสาร", minWidth: 145, cellRenderer: ReceiptLink,
    suppressKeyboardEvent: ({ event }) => event.target instanceof HTMLAnchorElement && event.key === "Enter" },
  { field: "date", headerName: "วันที่รับ", minWidth: 120 },
  { field: "year", headerName: "ปีงบประมาณ", minWidth: 110 },
  { field: "details", headerName: "หมายเหตุ", minWidth: 200, flex: 3 },
];
const defaults = { flex: 1, sortable: false, suppressMovable: true, suppressHeaderMenuButton: true };
const modules = [ClientSideRowModelModule];
const receiptTheme = issuanceGridTheme.withParams({ autoHeightMinBodyHeight: 0 });

export function ReceiptGrid({ rows }: { rows: ReceiptGridRow[] }) {
  const compact = rows.length <= 8;
  return <div style={compact ? undefined : { height: 470 }}>
    <AgGridReact rowData={rows} columnDefs={columns} modules={modules}
      defaultColDef={defaults} theme={receiptTheme} domLayout={compact ? "autoHeight" : "normal"} />
  </div>;
}

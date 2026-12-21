"use client";

import type { ColDef } from "ag-grid-community";
import { detailsColumn, ReferenceGrid, type ReferenceRow } from "../../../reference-grid";

export type ReceiptGridRow = ReferenceRow & { order: number; number: string; year: string; date: string; details: string };

const columns: ColDef<ReceiptGridRow>[] = [
  { field: "order", headerName: "ลำดับ", width: 90, flex: 0 },
  { field: "number", headerName: "เลขที่เอกสาร", minWidth: 145 },
  { field: "date", headerName: "วันที่รับ", minWidth: 150 },
  { field: "year", headerName: "ปีงบประมาณ", minWidth: 120 },
  { field: "details", headerName: "หมายเหตุ", minWidth: 200, flex: 3 },
  detailsColumn as ColDef<ReceiptGridRow>,
];

export function ReceiptGrid({ rows }: { rows: ReceiptGridRow[] }) {
  return <ReferenceGrid rows={rows} columns={columns} emptyMessage="ไม่พบเอกสารรับเข้าที่ตรงกับการค้นหา" />;
}

"use client";

import type { ColDef } from "ag-grid-community";
import type { IssueAuditRow, ReceiptAuditRow } from "@/lib/material-catalog/receiving-audit";
import { detailsColumn, PersonCell, ReferenceGrid, type ReferenceRow } from "../../reference-grid";

export type ReceiptAuditGridRow = ReferenceRow & Pick<ReceiptAuditRow, "quantity" | "price" | "remaining"> & {
  date: string; documentNumber: string; supplier: string; amount: number;
};
export type IssueAuditGridRow = ReferenceRow & Pick<IssueAuditRow, "quantity"> & {
  date: string; requisition: string; department: string; personName: string; personPhotoId?: string;
};

const quantity = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 8 });
const money = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const price = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 8 });
const number = (format: Intl.NumberFormat) => ({ valueFormatter: ({ value }: { value?: number }) => value == null ? "—" : format.format(value) });

const receiptColumns: ColDef<ReceiptAuditGridRow>[] = [
  { field: "date", headerName: "วันที่รับ", minWidth: 150 },
  { field: "documentNumber", headerName: "เลขที่เอกสาร", minWidth: 120 },
  { field: "supplier", headerName: "บริษัท", flex: 2, minWidth: 160 },
  { field: "quantity", headerName: "จำนวนรับ", minWidth: 100, type: "rightAligned", ...number(quantity) },
  { field: "price", headerName: "ราคาต่อหน่วย", minWidth: 120, type: "rightAligned", ...number(price) },
  { field: "amount", headerName: "จำนวนเงิน", minWidth: 120, type: "rightAligned", ...number(money) },
  { field: "remaining", headerName: "คงเหลือ", minWidth: 100, type: "rightAligned", ...number(quantity) },
  detailsColumn as ColDef<ReceiptAuditGridRow>,
];
const issueColumns: ColDef<IssueAuditGridRow>[] = [
  { field: "date", headerName: "วันที่จ่าย", minWidth: 150 },
  { field: "requisition", headerName: "เลขที่ขอเบิก", minWidth: 120 },
  { field: "department", headerName: "หน่วยงาน", flex: 2, minWidth: 160 },
  { colId: "requester", headerName: "ผู้เบิก", flex: 2, minWidth: 200, cellRenderer: PersonCell },
  { field: "quantity", headerName: "จำนวน", minWidth: 100, type: "rightAligned", ...number(quantity) },
  detailsColumn as ColDef<IssueAuditGridRow>,
];

export function ReceiptAuditGrid({ rows, emptyMessage }: { rows: ReceiptAuditGridRow[]; emptyMessage: string }) {
  return <ReferenceGrid rows={rows} columns={receiptColumns} emptyMessage={emptyMessage} />;
}

export function IssueAuditGrid({ rows, emptyMessage }: { rows: IssueAuditGridRow[]; emptyMessage: string }) {
  return <ReferenceGrid rows={rows} columns={issueColumns} emptyMessage={emptyMessage} />;
}

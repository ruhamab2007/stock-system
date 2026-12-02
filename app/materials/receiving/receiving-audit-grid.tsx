"use client";

import Link from "next/link";
import { CTooltip } from "@coreui/react";
import { CellStyleModule, ClientSideRowModelModule, LocaleModule, type ColDef, type ICellRendererParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import type { IssueAuditRow, ReceiptAuditRow } from "@/lib/material-catalog/receiving-audit";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";

const date = new Intl.DateTimeFormat("th-TH", { dateStyle: "short", timeZone: "Asia/Bangkok" });
const quantity = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 8 });
const price = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 8 });
const dateColumn = {
  field: "date", headerName: "วันที่", minWidth: 90,
  valueFormatter: ({ value }: { value?: string }) => {
    const parsed = new Date(`${value?.slice(0, 10)}T00:00:00+07:00`);
    return Number.isNaN(parsed.getTime()) ? "—" : date.format(parsed);
  },
} as const;
const materialColumn = { field: "name", headerName: "ชื่อวัสดุ", minWidth: 150, flex: 2 } as const;
const codeColumn = { field: "legacyCode", headerName: "รหัสวัสดุ (เก่า)", minWidth: 105 } as const;

type ReceiptContext = { showBaseHref: string };

function ReceiptLink({ data, column, context }: ICellRendererParams<ReceiptAuditRow, unknown, ReceiptContext>) {
  const editing = column?.getColId() === "edit";
  if (!data) return null;
  const action = editing ? "แก้ไขไม่ได้" : "เปิดรายละเอียดไม่ได้";
  const unavailable = !data.receiptId ? "ไม่พบเอกสารรับเข้าที่เชื่อมกับล็อตนี้" :
    editing && !data.editable ? "ล็อตนี้เคยจ่ายหรือยอดคงเหลือต่างจากจำนวนรับ" : undefined;
  if (unavailable) {
    const message = `${action} เพราะ${unavailable}`;
    return (
      <CTooltip content={message} placement="top" trigger={["hover", "focus"]}>
        <span tabIndex={0} data-receipt-tooltip>
          <span aria-hidden="true">—</span>
          <span className="visually-hidden">{message}</span>
        </span>
      </CTooltip>
    );
  }
  const href = `${context.showBaseHref}&receipt=${data.receiptId}`;
  return <Link className="btn btn-sm btn-outline-primary"
    href={editing ? `${href}&lot=${data.id}` : href}
    aria-haspopup="dialog" scroll={false}>
    {editing ? "แก้ไข" : "แสดง"}
  </Link>;
}

const receiptAction: ColDef<ReceiptAuditRow> = {
  width: 72, flex: 0, sortable: false, cellRenderer: ReceiptLink,
  suppressKeyboardEvent: ({ event }) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return false;
    if (target instanceof HTMLAnchorElement) return event.key === "Enter";
    if (event.key !== "Tab" || event.shiftKey) return false;
    const control = target.querySelector<HTMLElement>("a, [data-receipt-tooltip]");
    control?.focus();
    return Boolean(control);
  },
};
const receipts: ColDef<ReceiptAuditRow>[] = [
  dateColumn, materialColumn, codeColumn,
  { field: "quantity", headerName: "จำนวนรับ", minWidth: 82, type: "rightAligned", valueFormatter: ({ value }) => quantity.format(value) },
  { field: "price", headerName: "ราคาต่อหน่วย", minWidth: 108, type: "rightAligned", valueFormatter: ({ value }) => price.format(value) },
  { field: "remaining", headerName: "คงเหลือล็อต", minWidth: 100, type: "rightAligned", valueFormatter: ({ value }) => quantity.format(value) },
  { field: "supplier", headerName: "บริษัทที่ซื้อ", flex: 2, minWidth: 130 },
  { ...receiptAction, colId: "show", headerName: "แสดง" },
  { ...receiptAction, colId: "edit", headerName: "แก้ไข" },
];
const issues: ColDef<IssueAuditRow>[] = [
  dateColumn,
  { field: "requisition", headerName: "เลขที่ใบเบิก", minWidth: 105 },
  materialColumn, codeColumn,
  { field: "quantity", headerName: "จำนวน", minWidth: 82, type: "rightAligned", valueFormatter: ({ value }) => quantity.format(value) },
  { field: "department", headerName: "หน่วยงาน", flex: 2, minWidth: 130 },
  { field: "requester", headerName: "รหัสผู้เบิก", minWidth: 105 },
];
const modules = [CellStyleModule, ClientSideRowModelModule, LocaleModule];
const theme = issuanceGridTheme.withParams({ cellHorizontalPadding: 12, autoHeightMinBodyHeight: 0 });
const emptyTheme = theme.withParams({ autoHeightMinBodyHeight: 80 });
const defaults = { flex: 1, suppressMovable: true, suppressHeaderMenuButton: true, sortable: false };
const empty = { noRowsToShow: "เลือกปีงบประมาณและวัสดุเพื่อค้นหา" };
const noResults = { noRowsToShow: "ไม่พบรายการในปีงบประมาณที่เลือก" };

function AuditGrid<Row>({ rows, columns, selected, context }: {
  rows: Row[]; columns: ColDef<Row>[]; selected: boolean; context?: ReceiptContext;
}) {
  const scrollable = rows.length > 10;
  return <div style={scrollable ? { height: 440 } : undefined}>
    <AgGridReact rowData={rows} columnDefs={columns} defaultColDef={defaults} modules={modules}
      domLayout={scrollable ? "normal" : "autoHeight"} headerHeight={36} rowHeight={40}
      theme={rows.length ? theme : emptyTheme} localeText={selected ? noResults : empty} context={context} />
  </div>;
}

export function ReceiptAuditGrid({ rows, selected, showBaseHref }: {
  rows: ReceiptAuditRow[]; selected: boolean; showBaseHref: string;
}) {
  return <AuditGrid rows={rows} columns={receipts} selected={selected} context={{ showBaseHref }} />;
}

export function IssueAuditGrid({ rows, selected }: { rows: IssueAuditRow[]; selected: boolean }) {
  return <AuditGrid rows={rows} columns={issues} selected={selected} />;
}

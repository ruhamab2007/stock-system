"use client";

import { CFormInput } from "@coreui/react";
import { useId, useRef } from "react";
import {
  CellStyleModule,
  ClientSideRowModelModule,
  LocaleModule,
  type ColDef,
  type ColGroupDef,
  type GetRowIdParams,
  type ICellRendererParams,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";
import { StatusPill } from "../status-pill";

export type MaterialRow = {
  id: number;
  name: string;
  unit: string;
  requested: number;
  available: number | null;
  issued: boolean;
  lots: { id: number; remainingQuantity: number }[];
};

const quantityFormat = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 10 });

function QuantityInput({ data }: ICellRendererParams<MaterialRow>) {
  if (!data) return null;

  return (
    <CFormInput
      size="sm"
      type="number"
      name={`quantity[${data.id}]`}
      aria-label={`จำนวนจ่ายจริง ${data.name}`}
      min={0}
      max={data.available ?? 0}
      step="any"
      defaultValue={data.requested}
      required
    />
  );
}

function LotDetails({ data }: ICellRendererParams<MaterialRow>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  if (!data) return null;

  return <>
    <button type="button" className="btn btn-sm btn-outline-secondary"
      aria-label={`ดูรายละเอียดล็อต ${data.name}`} onClick={() => dialog.current?.showModal()}>รายละเอียด</button>
    <dialog ref={dialog} aria-labelledby={titleId} className="border rounded-3 p-3"
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}>
      <h3 id={titleId} className="h6">{data.name}</h3>
      {data.lots.length ? <ul className="ps-4">
        {data.lots.map(({ id, remainingQuantity }) => <li key={id}>
          ล็อต {id} · คงเหลือ {quantityFormat.format(remainingQuantity)} {data.unit}
        </li>)}
      </ul> : <p>ไม่มีล็อตที่พร้อมจ่าย</p>}
      <button type="button" className="btn btn-sm btn-outline-secondary"
        onClick={() => dialog.current?.close()}>ปิด</button>
    </dialog>
  </>;
}

const statusTones = { "จ่ายแล้ว": "ok", "วัสดุไม่พอ": "stop", "รอจ่าย": "warn" } as const;
type IssuanceStatus = keyof typeof statusTones;

function MaterialStatus({ value }: ICellRendererParams<MaterialRow, IssuanceStatus>) {
  return value ? <StatusPill tone={statusTones[value]} label={value} /> : null;
}

const statusColumn: ColDef<MaterialRow, IssuanceStatus> = {
  colId: "status", headerName: "สถานะ", minWidth: 112,
  valueGetter: ({ data }) => {
    if (!data) return undefined;
    if (data.issued) return "จ่ายแล้ว";
    return (data.available ?? 0) < data.requested ? "วัสดุไม่พอ" : "รอจ่าย";
  },
  cellRenderer: MaterialStatus,
};

const columns: (ColDef<MaterialRow> | ColGroupDef<MaterialRow>)[] = [
  { colId: "position", headerName: "ลำดับ", flex: 0, width: 78,
    valueGetter: ({ node }) => node?.rowIndex == null ? "" : node.rowIndex + 1 },
  { field: "name", headerName: "รายการวัสดุ", flex: 2, minWidth: 145 },
  {
    field: "available",
    headerName: "คงเหลือ",
    minWidth: 80,
    type: "rightAligned",
    valueFormatter: ({ value }) => value == null ? "—" : quantityFormat.format(value),
  },
  {
    headerName: "จำนวน",
    children: [
      { field: "requested", headerName: "ขอ", minWidth: 64, type: "rightAligned",
        valueFormatter: ({ value }) => quantityFormat.format(value) },
      { colId: "issueQuantity", headerName: "จ่าย", minWidth: 110, type: "rightAligned", cellRenderer: QuantityInput,
        suppressKeyboardEvent: ({ event }) => event.target instanceof HTMLInputElement && event.key !== "Tab" },
    ],
  },
  { field: "unit", headerName: "หน่วยนับ", minWidth: 75 },
  { colId: "details", headerName: "แสดงรายละเอียด", minWidth: 112, cellRenderer: LotDetails,
    suppressKeyboardEvent: ({ event }) => {
      if (!(event.target instanceof HTMLElement)) return false;
      if (event.target.closest("dialog")) return true;
      if (event.target instanceof HTMLButtonElement) return event.key === "Enter" || event.key === " ";
      if (event.key !== "Tab" || event.shiftKey) return false;
      const button = event.target.querySelector("button");
      button?.focus();
      return Boolean(button);
    } },
  statusColumn,
];

const modules = [ClientSideRowModelModule, CellStyleModule, LocaleModule];
const defaultColumn: ColDef<MaterialRow> = {
  flex: 1,
  sortable: false,
  suppressMovable: true,
  suppressHeaderMenuButton: true,
};
const localeText = { noRowsToShow: "ใบขอเบิกนี้ไม่มีรายการวัสดุ" };
const getRowId = ({ data }: GetRowIdParams<MaterialRow>) => String(data.id);
const compactTheme = issuanceGridTheme.withParams({ autoHeightMinBodyHeight: 0 });
const emptyTheme = compactTheme.withParams({ autoHeightMinBodyHeight: 80 });

export function MaterialGrid({ rows }: { rows: MaterialRow[] }) {
  return (
    <div className="issuance-grid">
      <AgGridReact
        modules={modules}
        theme={rows.length ? compactTheme : emptyTheme}
        defaultColDef={defaultColumn}
        columnDefs={columns}
        rowData={rows}
        getRowId={getRowId}
        localeText={localeText}
        domLayout="autoHeight"
        headerHeight={36}
        groupHeaderHeight={28}
        rowHeight={38}
        suppressColumnVirtualisation
      />
    </div>
  );
}

"use client";

import Link from "next/link";
import { GridPager } from "../grid-pager";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  CellStyleModule, ClientSideRowModelModule, LocaleModule, PaginationModule,
  type ColDef, type ICellRendererParams,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";
import { StatusPill } from "../status-pill";
import { removeMaterial, type CatalogResult } from "./actions";
import { removeSubdepartment } from "./partners/actions";

export type CatalogRow = {
  id: number;
  name: string;
  active?: number;
  href?: string;
  category?: string | null;
  department?: string | null;
  unit?: string | null;
  threshold?: number | null;
  stock?: number;
  reserved?: number;
  available?: number;
};

function EntryLink({ data }: ICellRendererParams<CatalogRow>) {
  if (!data) return null;
  return data.href ? <Link className="fw-semibold" href={data.href}>{data.name}</Link> : data.name;
}

type ActionParams = ICellRendererParams<CatalogRow> & {
  onEdit?: (id: number) => void;
  entity?: string;
  remove?: (id: number) => Promise<CatalogResult>;
};

function DeleteCatalogButton({ data, entity, remove }: { data: CatalogRow; entity: string; remove: (id: number) => Promise<CatalogResult> }) {
  const [pending, startTransition] = useTransition();
  return <button type="button" className="btn btn-sm btn-outline-danger" disabled={pending}
    aria-label={`ลบ ${data.name}`} onClick={() => {
      if (!window.confirm(`ยืนยันการลบ${entity} “${data.name}” (รหัส ${data.id}) หรือไม่?`)) return;
      startTransition(async () => {
        try {
          const result = await remove(data.id);
          if (!result.success) window.alert(result.message);
        } catch {
          window.alert(`ลบ${entity}ไม่สำเร็จ กรุณาลองใหม่`);
        }
      });
    }}>{pending ? "กำลังลบ…" : "ลบ"}</button>;
}

/** Edit (+ delete when supported) share one action column, like the details button on the requisition grid. */
function CatalogActions({ data, onEdit, entity, remove }: ActionParams) {
  if (!data) return null;
  const edit = onEdit
    ? <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(data.id)}
      aria-label={`แก้ไข ${data.name}`}>แก้ไข</button>
    : data.href ? <Link className="btn btn-sm btn-outline-primary" href={data.href}
      aria-label={`แก้ไข ${data.name}`}>แก้ไข</Link> : null;
  return <div className="d-flex align-items-center gap-2 h-100">
    {edit}
    {remove && entity && <DeleteCatalogButton data={data} entity={entity} remove={remove} />}
  </div>;
}

const firstColumns: ColDef<CatalogRow>[] = [
  { field: "id", headerName: "รหัส", flex: 1, minWidth: 80, maxWidth: 100 },
  { field: "name", headerName: "ชื่อ", flex: 2, minWidth: 180, cellRenderer: EntryLink,
    suppressKeyboardEvent: ({ event }) => event.target instanceof HTMLAnchorElement && event.key === "Enter" },
];
function CatalogStatus({ value, valueFormatted }: ICellRendererParams<CatalogRow, number>) {
  return valueFormatted
    ? <StatusPill tone={value ? "ok" : "neutral"} label={valueFormatted} />
    : null;
}

function stockLevel(row?: CatalogRow) {
  if (row?.stock == null || row.threshold == null) return undefined;
  const stock = Number(row.stock);
  const threshold = Number(row.threshold);
  if (!Number.isFinite(stock) || !Number.isFinite(threshold)) return undefined;
  if (stock < threshold) return "below";
  if (stock === threshold) return "equal";
  return "above";
}

const stockStatuses = {
  below: { label: "ต่ำกว่าเกณฑ์", tone: "stop" },
  equal: { label: "ถึงเกณฑ์เตือน", tone: "warn" },
  above: { label: "ปกติ", tone: "ok" },
} as const;

const wholeStock = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });
const stockColumn: ColDef<CatalogRow> = {
  field: "stock", headerName: "คงเหลือ", minWidth: 100, type: "rightAligned",
  valueFormatter: ({ value }) => value == null ? "—" : wholeStock.format(value),
};

const stockStatusColumn: ColDef<CatalogRow, keyof typeof stockStatuses> = {
  colId: "stockStatus", headerName: "สถานะสต็อก", minWidth: 150,
  valueGetter: ({ data }) => stockLevel(data),
  valueFormatter: ({ value }) => value ? stockStatuses[value].label : "—",
  cellRenderer: ({ value }: ICellRendererParams<CatalogRow, keyof typeof stockStatuses>) =>
    value ? <StatusPill {...stockStatuses[value]} /> : "—",
};

const activeColumn: ColDef<CatalogRow> = {
  field: "active", headerName: "สถานะ", minWidth: 120,
  valueFormatter: ({ value }) => value ? "ใช้งาน" : "ปิดใช้งาน",
  cellRenderer: CatalogStatus,
};
const categoryColumns = [...firstColumns, activeColumn];
const materialColumns: ColDef<CatalogRow>[] = [
  ...firstColumns,
  { field: "category", headerName: "ประเภท", minWidth: 125 },
  { field: "unit", headerName: "หน่วย", minWidth: 85 },
  { field: "stock", headerName: "คงเหลือ", minWidth: 100, type: "rightAligned" },
  { field: "threshold", headerName: "เกณฑ์เตือน", minWidth: 110, type: "rightAligned" },
  activeColumn,
];
const alertColumns: ColDef<CatalogRow>[] = [
  ...materialColumns.slice(0, -1),
  { field: "reserved", headerName: "ยอดจอง", minWidth: 105, type: "rightAligned" },
  { field: "available", headerName: "คงเหลือหลังหักจอง", minWidth: 155, type: "rightAligned" },
];
const requestableColumns = [
  ...firstColumns,
  { field: "unit", headerName: "หน่วย", minWidth: 85 },
  stockColumn,
  stockStatusColumn,
] satisfies ColDef<CatalogRow>[];
const controlSelector = "a[href], button:enabled";
const actionColumn: ColDef<CatalogRow> = {
  colId: "actions", headerName: "", width: 170, flex: 0, minWidth: 120, sortable: false,
  cellRenderer: CatalogActions,
  suppressKeyboardEvent: ({ event }) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return false;
    const controls = [...(target.closest(".ag-cell")?.querySelectorAll<HTMLElement>(controlSelector) ?? [])];
    if (event.key === "Enter" || event.key === " ") return target !== target.closest(".ag-cell") && controls.includes(target);
    if (event.key !== "Tab" || !controls.length) return false;
    const index = controls.indexOf(target);
    if (index === -1) { // focus is on the cell itself
      (event.shiftKey ? controls[controls.length - 1] : controls[0]).focus();
      return true;
    }
    return event.shiftKey ? index > 0 : index < controls.length - 1;
  },
};
const deleteParams = (entity: string, remove: (id: number) => Promise<CatalogResult>) => ({ entity, remove });
const managementColumns: ColDef<CatalogRow>[] = [
  { field: "id", headerName: "รหัส", width: 85, flex: 0 },
  { field: "name", headerName: "ชื่อวัสดุ", flex: 3, minWidth: 180 },
  { field: "category", headerName: "ประเภท", minWidth: 120 },
  stockColumn,
  stockStatusColumn,
  { ...activeColumn, width: 130, flex: 0 },
  { ...actionColumn, cellRendererParams: deleteParams("วัสดุ", removeMaterial) },
];
const categoryManagementColumns: ColDef<CatalogRow>[] = [
  { field: "name", headerName: "ชื่อประเภท", minWidth: 150 },
  { ...activeColumn, width: 130, flex: 0 },
  actionColumn,
];
const companyManagementColumns: ColDef<CatalogRow>[] = [
  { ...categoryManagementColumns[0], headerName: "ชื่อบริษัท" },
  ...categoryManagementColumns.slice(1),
];
const subdepartmentManagementColumns: ColDef<CatalogRow>[] = [
  { field: "name", headerName: "หน่วยงานย่อย", minWidth: 170 },
  { field: "department", headerName: "หน่วยงานหลัก", minWidth: 170 },
  { ...actionColumn, cellRendererParams: deleteParams("หน่วยงานย่อย", removeSubdepartment) },
];
const modules = [ClientSideRowModelModule, CellStyleModule, LocaleModule, PaginationModule];
const defaults = { flex: 1, sortable: false, suppressMovable: true, suppressHeaderMenuButton: true };
const localeText = { noRowsToShow: "ไม่พบรายการ", loadingOoo: "กำลังโหลด…" };
const defaultMaterialPageSize = 8;

const headerHeight = 46;
const rowHeight = 64;

export function CatalogGrid({ rows, isCategory, lowStock = false, requestable = false, management = false, bare = false, onEdit, emptyMessage }: {
  rows: CatalogRow[];
  isCategory: boolean;
  lowStock?: boolean;
  requestable?: boolean;
  management?: boolean | "companies" | "subdepartments";
  /** The caller already wraps the grid in its own `.x-grid` card. */
  bare?: boolean;
  onEdit?: (id: number) => void;
  emptyMessage?: string;
}) {
  const grid = useRef<AgGridReact<CatalogRow>>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultMaterialPageSize);
  const partyColumns = useMemo(() => {
    if (management !== "companies" && management !== "subdepartments") return undefined;
    const base = management === "companies" ? companyManagementColumns : subdepartmentManagementColumns;
    return base.map((column) => (
      column.colId === "actions" ? { ...column, cellRendererParams: { ...column.cellRendererParams, onEdit } } : column
    ));
  }, [management, onEdit]);
  const columns = partyColumns ?? (management ? (isCategory ? categoryManagementColumns : managementColumns)
    : requestable ? requestableColumns : lowStock ? alertColumns : isCategory ? categoryColumns : materialColumns);
  // Same shape as the requisition grid: auto-height rows, external pager inside the white `.x-grid` card.
  const paged = !lowStock;
  const content = <>
    <div className={rows.length ? undefined : "tracking-grid-empty"} style={paged ? undefined : { height: 470 }}>
      <AgGridReact ref={grid} rowData={rows} columnDefs={columns}
        pagination={paged} paginationPageSize={pageSize} suppressPaginationPanel
        onPaginationChanged={paged ? ({ api }) => setPage(api.paginationGetCurrentPage() + 1) : undefined}
        domLayout={paged ? "autoHeight" : "normal"} headerHeight={headerHeight} rowHeight={rowHeight}
        modules={modules} defaultColDef={defaults} theme={issuanceGridTheme}
        localeText={{ ...localeText, ...(emptyMessage ? { noRowsToShow: emptyMessage } : {}) }} />
    </div>
    {paged &&
      <GridPager ariaLabel="หน้ารายการ" page={page} pageSize={pageSize} total={rows.length}
        onPage={(number) => grid.current?.api.paginationGoToPage(number - 1)}
        onPageSize={(size) => {
          grid.current?.api.paginationGoToFirstPage();
          setPageSize(size);
        }} />}
  </>;
  return management || bare ? content : <div className="x-grid mb-0">{content}</div>;
}

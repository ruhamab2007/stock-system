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

function EditCatalogEntry({ data, onEdit }: ICellRendererParams<CatalogRow> & { onEdit?: (id: number) => void }) {
  if (data && onEdit) {
    return <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(data.id)}
      aria-label={`แก้ไข ${data.name}`}>แก้ไข</button>;
  }
  return data?.href ? <Link className="btn btn-sm btn-outline-primary" href={data.href}
    aria-label={`แก้ไข ${data.name}`}>แก้ไข</Link> : null;
}

function DeleteCatalogButton({ data, entity, remove }: ICellRendererParams<CatalogRow> & {
  entity: string;
  remove: (id: number) => Promise<CatalogResult>;
}) {
  const [pending, startTransition] = useTransition();
  if (!data) return null;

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
const editColumn: ColDef<CatalogRow> = {
    colId: "edit", headerName: "แก้ไข", width: 100, flex: 0, sortable: false,
    cellRenderer: EditCatalogEntry,
    suppressKeyboardEvent: ({ event }) => {
      const control = event.target instanceof HTMLElement ? event.target.querySelector<HTMLElement>("a, button") : null;
      if (event.key === "Tab" && !event.shiftKey && control) {
        control.focus();
        return true;
      }
      if (event.target instanceof HTMLButtonElement) return event.key === "Enter" || event.key === " ";
      return event.key === "Enter" && event.target instanceof HTMLAnchorElement;
    },
};
const deleteColumn: ColDef<CatalogRow> = {
  colId: "delete", headerName: "ลบ", width: 110, flex: 0, sortable: false,
  cellRenderer: DeleteCatalogButton,
  suppressKeyboardEvent: ({ event }) => {
    if (event.target instanceof HTMLButtonElement) return event.key === "Enter" || event.key === " ";
    if (event.key !== "Tab" || event.shiftKey || !(event.target instanceof HTMLElement)) return false;
    const button = event.target.querySelector("button:enabled");
    if (!(button instanceof HTMLButtonElement)) return false;
    button.focus();
    return true;
  },
};
const managementColumns: ColDef<CatalogRow>[] = [
  { field: "id", headerName: "รหัส", width: 85, flex: 0 },
  { field: "name", headerName: "ชื่อวัสดุ", flex: 3, minWidth: 180 },
  { field: "category", headerName: "ประเภท", minWidth: 120 },
  stockColumn,
  stockStatusColumn,
  { ...activeColumn, width: 130, flex: 0 },
  editColumn,
  { ...deleteColumn, cellRendererParams: { entity: "วัสดุ", remove: removeMaterial } },
];
const categoryManagementColumns: ColDef<CatalogRow>[] = [
  { field: "name", headerName: "ชื่อประเภท", minWidth: 150 },
  { ...activeColumn, width: 130, flex: 0 },
  editColumn,
];
const companyManagementColumns: ColDef<CatalogRow>[] = [
  { ...categoryManagementColumns[0], headerName: "ชื่อบริษัท" },
  ...categoryManagementColumns.slice(1),
];
const subdepartmentManagementColumns: ColDef<CatalogRow>[] = [
  { field: "name", headerName: "หน่วยงานย่อย", minWidth: 170 },
  { field: "department", headerName: "หน่วยงานหลัก", minWidth: 170 },
  { ...deleteColumn, cellRendererParams: { entity: "หน่วยงานย่อย", remove: removeSubdepartment } },
  editColumn,
];
const modules = [ClientSideRowModelModule, CellStyleModule, LocaleModule, PaginationModule];
const defaults = { flex: 1, sortable: true, suppressMovable: true, suppressHeaderMenuButton: true };
const localeText = { noRowsToShow: "ไม่พบรายการ", loadingOoo: "กำลังโหลด…" };
const defaultMaterialPageSize = 8;

export function CatalogGrid({ rows, isCategory, lowStock = false, requestable = false, management = false, onEdit, rowHeight }: {
  rows: CatalogRow[];
  isCategory: boolean;
  lowStock?: boolean;
  requestable?: boolean;
  management?: boolean | "companies" | "subdepartments";
  onEdit?: (id: number) => void;
  rowHeight?: number;
}) {
  const grid = useRef<AgGridReact<CatalogRow>>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultMaterialPageSize);
  const partyColumns = useMemo(() => {
    if (management !== "companies" && management !== "subdepartments") return undefined;
    const base = management === "companies" ? companyManagementColumns : subdepartmentManagementColumns;
    return base.map((column) => (
      column.colId === "edit" ? { ...column, cellRendererParams: { onEdit } } : column
    ));
  }, [management, onEdit]);
  const columns = partyColumns ?? (management ? (isCategory ? categoryManagementColumns : managementColumns)
    : requestable ? requestableColumns : lowStock ? alertColumns : isCategory ? categoryColumns : materialColumns);
  const materialList = requestable || (management === true && !isCategory);
  const compact = materialList || (management && rows.length <= (isCategory ? 20 : 8));
  // The pager footer must sit inside the white `.x-grid` card, otherwise it shows the page canvas colour.
  const content = <>
    <div className={management || materialList ? undefined : "x-grid"}
      style={compact ? undefined : { height: 470 }}>
      <AgGridReact ref={grid} rowData={rows} columnDefs={columns}
        pagination={materialList} paginationPageSize={pageSize} suppressPaginationPanel
        onPaginationChanged={materialList ? ({ api }) => setPage(api.paginationGetCurrentPage() + 1) : undefined}
        domLayout={compact ? "autoHeight" : "normal"} headerHeight={management ? 36 : undefined}
        rowHeight={rowHeight ?? (management && isCategory ? 38 : undefined)}
        modules={modules} defaultColDef={defaults} localeText={localeText} theme={issuanceGridTheme} />
    </div>
    {materialList &&
      <GridPager ariaLabel="หน้ารายการวัสดุ" page={page} pageSize={pageSize} total={rows.length}
        onPage={(number) => grid.current?.api.paginationGoToPage(number - 1)}
        onPageSize={(size) => {
          grid.current?.api.paginationGoToFirstPage();
          setPageSize(size);
        }} />}
  </>;
  return materialList && !management ? <div className="x-grid mb-0">{content}</div> : content;
}

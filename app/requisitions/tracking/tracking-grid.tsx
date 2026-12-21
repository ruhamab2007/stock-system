"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ClientSideRowModelModule, LocaleModule, RowStyleModule, type ColDef, type GetRowIdParams, type ICellRendererParams, type RowClickedEvent, type SuppressKeyboardEventParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";
import { statusLabels, type RequestStatus } from "@/lib/requisitions/status";
import { AccountPhoto } from "../../account-photo";
import { StatusPill } from "../../status-pill";

export type TrackingGridRow = {
  id: number;
  reference: string;
  href?: string;
  date: string;
  materials: string;
  materialsMore: number;
  materialsFull: string;
  department: string | null;
  requester: string;
  requesterPhotoId?: string;
  status: RequestStatus;
};

const statusTones = { N: "brand", P: "info", R: "warn", F: "ok", C: "stop" } as const;

function StatusCell({ data }: ICellRendererParams<TrackingGridRow>) {
  return data && (
    <div className="d-flex align-items-center gap-2 h-100">
      <StatusPill tone={statusTones[data.status] ?? "neutral"} label={statusLabels[data.status] || data.status || "—"} />
    </div>
  );
}

function MaterialsCell({ data }: ICellRendererParams<TrackingGridRow>) {
  if (!data) return null;
  return <div className="d-flex flex-column justify-content-center h-100 lh-base">
    <div className="d-flex min-w-0 fw-semibold" title={data.materialsFull || undefined}>
      <span className="text-truncate">{data.materials || "—"}</span>
      {data.materialsMore > 0 && <span className="flex-shrink-0 text-nowrap">&nbsp;และอีก {data.materialsMore} รายการ</span>}
    </div>
    <small className="text-body-secondary text-truncate" title={data.department ?? undefined}>
      {data.department || "—"}
    </small>
  </div>;
}

function RequesterCell({ data }: ICellRendererParams<TrackingGridRow>) {
  return data && <div className="d-flex align-items-center gap-2 h-100 min-w-0">
    <AccountPhoto uniStaffId={data.requesterPhotoId} />
    <span className="text-truncate" title={data.requester}>{data.requester || "—"}</span>
  </div>;
}

function DetailsCell({ data }: ICellRendererParams<TrackingGridRow>) {
  return data?.href && <div className="d-flex align-items-center h-100">
    <Link href={data.href} prefetch={false}
      aria-label={`ดูรายละเอียดใบขอเบิก ${data.reference}`} className="btn btn-sm btn-outline-primary">
      ดูรายละเอียด
    </Link>
  </div>;
}

function focusCellLink({ event }: SuppressKeyboardEventParams<TrackingGridRow>) {
  const link = event.target instanceof HTMLElement ? event.target.querySelector("a") : null;
  if (event.key === "Tab" && !event.shiftKey && link) {
    link.focus();
    return true;
  }
  return event.key === "Enter" && event.target instanceof HTMLAnchorElement;
}

const baseColumns: ColDef<TrackingGridRow>[] = [
  { field: "reference", headerName: "เลขที่ขอเบิก", minWidth: 125 },
  { field: "materials", headerName: "รายการวัสดุ / หน่วยงาน", minWidth: 180, flex: 3, cellRenderer: MaterialsCell },
];
const requesterColumn: ColDef<TrackingGridRow> = { field: "requester", headerName: "ผู้ขอเบิก", minWidth: 200, flex: 2, cellRenderer: RequesterCell };
const statusColumn: ColDef<TrackingGridRow> = {
  field: "status", headerName: "สถานะ", minWidth: 155, cellRenderer: StatusCell,
};
const trailingColumns: ColDef<TrackingGridRow>[] = [
  { field: "date", headerName: "วันที่ขอเบิก", minWidth: 150 },
  { colId: "details", headerName: "", minWidth: 125, cellRenderer: DetailsCell, suppressKeyboardEvent: focusCellLink },
];
const defaults = { flex: 1, sortable: false, suppressMovable: true, suppressHeaderMenuButton: true };
const headerHeight = 46;
const rowHeight = 64;
const modules = [ClientSideRowModelModule, LocaleModule, RowStyleModule];
const localeText = { noRowsToShow: "ไม่มีรายการ" };
const getRowId = ({ data }: GetRowIdParams<TrackingGridRow>) => String(data.id);
const getRowClass = ({ data }: { data?: TrackingGridRow }) => data?.href ? "x-row-link" : undefined;

export function TrackingGrid({ rows, emptyMessage, showRequester = false }: {
  rows: TrackingGridRow[];
  emptyMessage?: string;
  showRequester?: boolean;
}) {
  const router = useRouter();
  const columns = useMemo(() => showRequester
    ? [...baseColumns, requesterColumn, statusColumn, ...trailingColumns]
    : [...baseColumns, statusColumn, ...trailingColumns], [showRequester]);
  const openRow = ({ data, event }: RowClickedEvent<TrackingGridRow>) => {
    if (data?.href && !(event?.target instanceof Element && event.target.closest("a"))) router.push(data.href);
  };

  return (
      <div className={rows.length ? undefined : "tracking-grid-empty"}>
        <AgGridReact rowData={rows} getRowId={getRowId} columnDefs={columns} defaultColDef={defaults}
          modules={modules} theme={issuanceGridTheme} localeText={emptyMessage ? { noRowsToShow: emptyMessage } : localeText}
          headerHeight={headerHeight} rowHeight={rowHeight} domLayout="autoHeight"
          getRowClass={getRowClass} onRowClicked={openRow} />
      </div>
  );
}

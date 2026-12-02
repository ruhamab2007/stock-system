"use client";

import Link from "next/link";
import { ClientSideRowModelModule, LocaleModule, type ColDef, type GetRowIdParams, type ICellRendererParams, type SuppressKeyboardEventParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";
import { statusLabels, type RequestStatus } from "@/lib/requisitions/status";
import { StatusPill } from "../../status-pill";

export type TrackingGridRow = {
  id: number;
  reference: string;
  href?: string;
  date: string;
  subject: string;
  department: string | null;
  requester: string;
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

function SubjectCell({ data }: ICellRendererParams<TrackingGridRow>) {
  if (!data) return null;
  return <div className="d-flex flex-column justify-content-center h-100 lh-base">
    <span className="fw-semibold text-truncate" title={data.subject}>{data.subject || "—"}</span>
    <small className="text-body-secondary text-truncate" title={data.department ?? undefined}>
      {data.department || "—"}
    </small>
  </div>;
}

function DetailsCell({ data }: ICellRendererParams<TrackingGridRow>) {
  return data?.href && <div className="d-flex align-items-center h-100">
    <Link href={data.href} prefetch={false} scroll={false} aria-haspopup="dialog"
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
  { field: "subject", headerName: "เรื่อง / หน่วยงาน", minWidth: 180, flex: 3, cellRenderer: SubjectCell },
  { field: "requester", headerName: "ผู้ขอเบิก", minWidth: 115 },
];
const statusColumn: ColDef<TrackingGridRow> = {
  field: "status", headerName: "สถานะ", minWidth: 155, cellRenderer: StatusCell,
};
const trailingColumns: ColDef<TrackingGridRow>[] = [
  { field: "date", headerName: "วันที่ขอเบิก", minWidth: 115 },
  { colId: "details", headerName: "", minWidth: 125, cellRenderer: DetailsCell, suppressKeyboardEvent: focusCellLink },
];
const columns = [...baseColumns, statusColumn, ...trailingColumns];
const defaults = { flex: 1, sortable: false, suppressMovable: true, suppressHeaderMenuButton: true };
const headerHeight = 46;
const rowHeight = 64;
const modules = [ClientSideRowModelModule, LocaleModule];
const localeText = { noRowsToShow: "ไม่มีรายการ" };
const getRowId = ({ data }: GetRowIdParams<TrackingGridRow>) => String(data.id);

export function TrackingGrid({ rows, emptyMessage }: {
  rows: TrackingGridRow[];
  emptyMessage?: string;
}) {
  return (
      <div className={rows.length ? undefined : "tracking-grid-empty"}>
        <AgGridReact rowData={rows} getRowId={getRowId} columnDefs={columns} defaultColDef={defaults}
          modules={modules} theme={issuanceGridTheme} localeText={emptyMessage ? { noRowsToShow: emptyMessage } : localeText}
          headerHeight={headerHeight} rowHeight={rowHeight} domLayout="autoHeight" />
      </div>
  );
}

"use client";

import { SaveButtonLabel } from "@/app/save-button-label";
import { CModalBody, CModalFooter } from "@coreui/react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useMemo, useRef, useState, useTransition } from "react";
import { CellStyleModule, ClientSideRowModelModule, LocaleModule, PaginationModule, type ColDef, type ICellRendererParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { issuanceGridTheme } from "@/lib/material-issuance/grid-theme";
import { saveOpeningBalance } from "./opening-actions";
import { GridPager } from "../../grid-pager";
import { FormPopup } from "../../material-issuance/form-popup";

type OpeningBalance = { year: number; amount: string };
type OpeningRow = OpeningBalance & { duplicate: boolean };
const money = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function OpeningBalanceForm({ year, years, entry, onClose }: {
  year: number;
  years: number[];
  entry?: OpeningBalance;
  onClose: () => void;
}) {
  const [result, action, pending] = useActionState(saveOpeningBalance, null);
  return <><CModalBody><form id="opening-editor-form" method="post" onSubmit={(event) => {
    event.preventDefault();
    if (pending || result?.success) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }}>
    <fieldset disabled={pending || result?.success} className="catalog-modal-fields d-flex flex-column">
      <input type="hidden" name="mode" value={entry ? "edit" : "add"} />
      {result && <p className={`alert mb-0 alert-${result.success ? "success" : "danger"}`}
        role={result.success ? "status" : "alert"}>{result.message}</p>}
      <div className="material-field material-field-short">
        <label className="form-label" htmlFor="opening-year">ปีงบประมาณ</label>
        {entry ? <>
          <input type="hidden" name="year" value={entry.year} />
          <input className="form-control" id="opening-year" value={entry.year} readOnly />
        </> : <select className="form-select" id="opening-year" name="year" defaultValue={year}>
          {years.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>}
      </div>
      <div className="material-field material-field-short">
        <label className="form-label" htmlFor="opening-amount">ยอดยกมาจากปีที่แล้ว</label>
        <input className="form-control" id="opening-amount" name="amount" type="number" step="0.01"
          min="0" max="999999999999.99" defaultValue={entry ? Number(entry.amount).toFixed(2) : ""} required />
      </div>
    </fieldset>
  </form></CModalBody>
    <CModalFooter>
      <button type="button" className="btn btn-outline-secondary" onClick={onClose} disabled={pending}>
        {result?.success ? "ปิด" : "ยกเลิก"}
      </button>
      {!result?.success && <button form="opening-editor-form" type="submit" className="btn btn-primary" disabled={pending}>
        <SaveButtonLabel pending={pending} label="บันทึก" />
      </button>}
    </CModalFooter>
  </>;
}

function BalanceActions({ data, onEdit }: ICellRendererParams<OpeningRow> & { onEdit: (row: OpeningRow) => void }) {
  const [pending, startTransition] = useTransition();
  if (!data) return null;
  return <div className="d-flex align-items-center gap-2 h-100">
    <button type="button" onClick={() => onEdit(data)} className="btn btn-sm btn-outline-primary"
      aria-label={`แก้ไขยอดยกมาปี ${data.year}`}>แก้ไข</button>
    <button type="button" className="btn btn-sm btn-outline-danger" disabled={pending}
      aria-label={`ลบยอดยกมาปี ${data.year}`} onClick={() => {
        if (!window.confirm(`ยืนยันการลบยอดยกมาปี ${data.year} หรือไม่?`)) return;
        const form = new FormData();
        form.set("year", String(data.year));
        form.set("mode", "delete");
        startTransition(async () => {
          try {
            const result = await saveOpeningBalance(null, form);
            if (!result.success) window.alert(result.message);
          } catch {
            window.alert("ลบยอดยกมาไม่สำเร็จ กรุณาลองใหม่");
          }
        });
      }}>ลบ</button>
  </div>;
}

const columns: ColDef<OpeningRow>[] = [
  { field: "year", headerName: "ปีงบประมาณ", minWidth: 130, flex: 1 },
  { field: "amount", headerName: "ยอดยกมา (บาท)", minWidth: 170, flex: 2, type: "rightAligned",
    valueFormatter: ({ value }) => money.format(Number(value)) },
  { colId: "actions", headerName: "", width: 150, flex: 0, sortable: false, cellRenderer: BalanceActions,
    suppressKeyboardEvent: ({ event }) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return false;
      const controls = [...(target.closest(".ag-cell")?.querySelectorAll<HTMLElement>("button:enabled") ?? [])];
      if (target.matches("button")) {
        if (event.key === "Enter" || event.key === " ") return true;
        if (event.key !== "Tab") return false;
        const index = controls.indexOf(target);
        return event.shiftKey ? index > 0 : index < controls.length - 1;
      }
      if (event.key !== "Tab" || !controls.length) return false;
      (event.shiftKey ? controls[controls.length - 1] : controls[0]).focus();
      return true;
    } },
];
const modules = [ClientSideRowModelModule, LocaleModule, PaginationModule, CellStyleModule];
const localeText = { noRowsToShow: "ไม่พบข้อมูลยอดยกมา" };
const defaultColDef = { suppressMovable: true, suppressHeaderMenuButton: true, sortable: false };

function OpeningBalanceGrid({ rows, onEdit }: { rows: OpeningRow[]; onEdit: (row: OpeningRow) => void }) {
  const grid = useRef<AgGridReact<OpeningRow>>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const editableColumns = useMemo(() => columns.map((column) => column.colId === "actions"
    ? { ...column, cellRendererParams: { onEdit } } : column), [onEdit]);
  return <>
    <div className={rows.length ? undefined : "tracking-grid-empty"}>
      <AgGridReact ref={grid} rowData={rows} columnDefs={editableColumns} defaultColDef={defaultColDef} modules={modules}
        theme={issuanceGridTheme} localeText={localeText} domLayout="autoHeight" headerHeight={46} rowHeight={64}
        pagination paginationPageSize={pageSize} suppressPaginationPanel
        onPaginationChanged={({ api }) => setPage(api.paginationGetCurrentPage() + 1)} />
    </div>
    <GridPager ariaLabel="หน้ารายการยอดยกมา" page={page} pageSize={pageSize} total={rows.length}
      onPage={(number) => grid.current?.api.paginationGoToPage(number - 1)}
      onPageSize={(size) => {
        grid.current?.api.paginationGoToFirstPage();
        setPageSize(size);
      }} />
  </>;
}

export function OpeningBalanceList({ rows, year, years, initialEntry, legacyCloseHref }: {
  rows: OpeningRow[];
  year: number;
  years: number[];
  initialEntry?: OpeningRow;
  legacyCloseHref?: string;
}) {
  const router = useRouter();
  const [editor, setEditor] = useState<OpeningRow | "new" | null>(initialEntry ?? null);
  const close = () => {
    setEditor(null);
    if (legacyCloseHref) router.replace(legacyCloseHref, { scroll: false });
  };
  return <>
    <section className="x-grid" aria-labelledby="opening-list-heading">
      <div className="x-grid-head px-3 py-3 d-flex flex-wrap gap-2 align-items-center">
        <h2 id="opening-list-heading" className="h5 mb-0 me-auto">ข้อมูลยอดยกมา</h2>
        <button type="button" className="btn btn-primary" onClick={() => setEditor("new")}>+ เพิ่มยอดยกมา</button>
      </div>
      <OpeningBalanceGrid rows={rows} onEdit={setEditor} />
    </section>
    {editor && <FormPopup title={editor === "new" ? "บันทึกข้อมูลยอดยกมา" : "แก้ไขข้อมูลยอดยกมา"} onClose={close}>
      {editor !== "new" && editor.duplicate
        ? <CModalBody><p className="alert alert-warning mb-0" role="alert">พบยอดยกมาซ้ำในปีนี้ กรุณาตรวจสอบข้อมูล</p></CModalBody>
        : <OpeningBalanceForm year={year} years={years} entry={editor === "new" ? undefined : editor} onClose={close} />}
    </FormPopup>}
  </>;
}

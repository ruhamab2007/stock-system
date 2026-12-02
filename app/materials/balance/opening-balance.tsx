import { listOpeningBalances } from "@/lib/material-catalog/opening-balances";
import { OpeningBalanceList } from "./opening-controls";

const path = "/materials/balance";

function parseYear(value: string | string[] | undefined) {
  return typeof value === "string" && /^25\d{2}$/.test(value) ? Number(value) : undefined;
}

export async function OpeningBalanceContent({ year, edit, currentYear }: {
  year: string | string[] | undefined;
  edit: string | string[] | undefined;
  currentYear: number;
}) {
  const selectedYear = parseYear(year);
  const editYear = parseYear(edit);
  let entries: Awaited<ReturnType<typeof listOpeningBalances>>;
  try {
    entries = await listOpeningBalances();
  } catch {
    return <p role="alert" className="alert alert-danger">โหลดยอดยกมาไม่สำเร็จ กรุณาลองใหม่</p>;
  }

  const editing = entries.filter((entry) => entry.year === editYear);
  const entry = editing.length === 1 ? editing[0] : undefined;
  const years = Array.from({ length: 100 }, (_, index) => 2500 + index);
  const listHref = `${path}?view=opening${selectedYear ? `&year=${selectedYear}` : ""}`;
  const counts = new Map<number, number>();
  for (const row of entries) counts.set(row.year, (counts.get(row.year) ?? 0) + 1);
  const rows = entries.filter(({ year }) => !selectedYear || year === selectedYear)
    .map((row) => ({ ...row, duplicate: (counts.get(row.year) ?? 0) > 1 }));

  return <div className="d-grid gap-3">
    <form key={listHref} method="get" action={path} className="card card-body material-search">
      <input type="hidden" name="view" value="opening" />
      <div className="d-flex flex-wrap align-items-center justify-content-start gap-2">
        <label htmlFor="opening-search-year">ปีงบประมาณ</label>
        <select id="opening-search-year" name="year" className="form-select form-select-sm w-auto"
          defaultValue={selectedYear ?? currentYear}>
          <option value="">ทุกปีงบประมาณ</option>
          {years.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
        <button type="submit" className="btn btn-sm btn-outline-primary">ค้นหา</button>
      </div>
    </form>
    {editYear && !entry && <p role="alert" className="alert alert-warning mb-0">
      {editing.length ? "พบยอดยกมาซ้ำในปีนี้ กรุณาตรวจสอบข้อมูล" : "ไม่พบยอดยกมาที่ต้องการแก้ไข"}
    </p>}
    <OpeningBalanceList key={`${listHref}|${editYear ?? ""}`} rows={rows} year={selectedYear ?? currentYear}
      years={years} initialEntry={entry ? { ...entry, duplicate: false } : undefined}
      legacyCloseHref={entry ? listHref : undefined} />
  </div>;
}

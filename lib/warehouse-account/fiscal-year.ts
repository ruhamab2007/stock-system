export function currentFiscalYear(date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);
  const year = Number(parts.find(({ type }) => type === "year")?.value);
  const month = Number(parts.find(({ type }) => type === "month")?.value);
  return year + (month >= 10 ? 544 : 543);
}

export function parseFiscalYear(value: string): number | null {
  if (/^\d{2}$/.test(value)) return 2500 + Number(value);
  if (/^25\d{2}$/.test(value)) return Number(value);
  return null;
}

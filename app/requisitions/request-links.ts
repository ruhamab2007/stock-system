import { parseRequestGroup, type RequestGroup } from "@/lib/requisitions/status";
import type { RequestHistoryScope } from "@/lib/requisitions/track-requests";

export const listPath = "/requisitions";
export const defaultPageSize = 8;
export const maxPageSize = 100;

const requestDateFormat = new Intl.DateTimeFormat("th-TH", {
  day: "2-digit", month: "long", year: "numeric", timeZone: "Asia/Bangkok",
});

/** Full Thai date, e.g. "11 ธันวาคม 2569". */
export function formatRequestDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00+07:00`);
  return Number.isNaN(date.getTime()) ? "—" : requestDateFormat.format(date);
}

const requestTimeFormat = new Intl.DateTimeFormat("th-TH", {
  hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Bangkok",
});

/** Full Thai date plus " 14:32 น." when the stored value carries a time (legacy rows are midnight → date only). */
export function formatRequestDateTime(value: string | null | undefined) {
  const day = formatRequestDate(value);
  const clock = value?.slice(11, 19);
  if (day === "—" || !clock || clock === "00:00:00") return day;
  const time = new Date(`${value!.slice(0, 10)}T${clock}+07:00`);
  return Number.isNaN(time.getTime()) ? day : `${day} เวลา ${requestTimeFormat.format(time)} น.`;
}

export function positiveId(value: string | string[] | undefined) {
  if (typeof value !== "string" || !/^\d{1,10}$/.test(value)) return undefined;
  const id = Number(value);
  return id > 0 && id <= 2_147_483_647 ? id : undefined;
}

/** List URL: `group` is only written for the closed tab (`done`), the open tab is the default. */
export function requestHref(history: RequestHistoryScope, group: RequestGroup, query: string, page: number, pageSize: number, year?: string, material?: number) {
  const params = new URLSearchParams();
  if (history !== "visible") params.set("history", history);
  if (group === "done") params.set("group", group);
  if (query) params.set("q", query);
  if (year) params.set("year", year);
  if (material) params.set("material", String(material));
  if (page > 1) params.set("page", String(page));
  if (pageSize !== defaultPageSize) params.set("size", String(pageSize));
  return params.size ? `${listPath}?${params}` : listPath;
}

/** Detail / new / edit pages remember the list view they came from in a `list` query param. */
export function pageHref(pathname: string, listHref: string) {
  const query = listHref.split("?")[1];
  return query ? `${pathname}?${new URLSearchParams({ list: query })}` : pathname;
}

/** Rebuild the list URL from an untrusted `list` param so only known list filters survive. */
export function readListParam(value: string | string[] | undefined) {
  const source = new URLSearchParams(typeof value === "string" ? value.slice(0, 600) : "");
  const history = source.get("history") === "personal" || source.get("history") === "department"
    ? source.get("history") as RequestHistoryScope : "visible";
  const year = source.get("year");
  const size = positiveId(source.get("size") ?? undefined) ?? defaultPageSize;
  return {
    history,
    href: requestHref(history, parseRequestGroup(source.get("group") ?? undefined),
      (source.get("q") ?? "").trim().slice(0, 150), positiveId(source.get("page") ?? undefined) ?? 1,
      size <= maxPageSize ? size : defaultPageSize, year && /^25\d{2}$/.test(year) ? year : undefined,
      positiveId(source.get("material") ?? undefined)),
  };
}

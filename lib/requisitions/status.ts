export const groups = {
  open: { label: "รอดำเนินการ", statuses: ["N", "P", "R"] },
  done: { label: "เสร็จสิ้น", statuses: ["F", "C"] },
} as const;

export type RequestGroup = keyof typeof groups;
export const requestGroupKeys = ["open", "done"] as const satisfies readonly RequestGroup[];

/** `group=done` selects the closed tab; everything else (none, `open`, legacy `new` / `working`) is the open tab. */
export function parseRequestGroup(value: string | string[] | undefined): RequestGroup {
  return value === "done" ? "done" : "open";
}

export const statusLabels = {
  N: "ยังไม่ดำเนินการ", P: "กำลังดำเนินการ", R: "รอสั่งของ", F: "จ่ายเสร็จ", C: "ยกเลิก",
};
export type RequestStatus = keyof typeof statusLabels;
export const openStatuses = groups.open.statuses;

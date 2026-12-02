export const groups = {
  new: { label: "ใบใหม่", statuses: ["N"] },
  working: { label: "กำลังดำเนินการ", statuses: ["P", "R"] },
  closed: { label: "สิ้นสุด", statuses: ["F", "C"] },
} as const;

export type RequestGroup = keyof typeof groups;
export const statusLabels = {
  N: "ยังไม่ดำเนินการ", P: "กำลังดำเนินการ", R: "รอสั่งของ", F: "จ่ายเสร็จ", C: "ยกเลิก",
};
export type RequestStatus = keyof typeof statusLabels;
export const openStatuses = ["N", "P", "R"] as const;

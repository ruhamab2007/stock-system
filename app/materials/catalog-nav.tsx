import Link from "next/link";

const sections = [
  ["materials", "/materials", "วัสดุ"],
  ["categories", "/materials?view=categories", "ประเภทวัสดุ"],
  ["supplier", "/materials/partners", "ผู้จำหน่าย"],
  ["subdepartment", "/materials/partners?view=subdepartments", "หน่วยงานย่อย"],
  ["receiving", "/materials/receiving", "รับวัสดุเข้าคลัง"],
  ["receiving-history", "/materials/receiving/history", "ประวัติรับเข้า"],
  ["balance", "/materials/balance", "ยอดคงเหลือ"],
  ["alerts", "/materials/alerts", "เตือนยอดต่ำ"],
  ["reports", "/materials/reports", "รายงานคลัง"],
] as const;

export function CatalogNav({ active }: { active: (typeof sections)[number][0] }) {
  return <nav className="nav nav-pills gap-2" aria-label="ส่วนข้อมูลวัสดุ">
    {sections.map(([key, href, label]) => (
      <Link key={key} href={href} className={`nav-link${key === active ? " active" : ""}`}
        aria-current={key === active ? "page" : undefined}>{label}</Link>
    ))}
  </nav>;
}

"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./Header.module.css";

const SECTIONS: Record<string, string> = { employees: "พนักงาน", attendance: "การลงเวลา", leave: "ใบลา", requests: "คำขอ", payroll: "เงินเดือน", documents: "เอกสาร / หัวกระดาษ", reports: "รายงาน Excel", holidays: "วันหยุดบริษัท", tasks: "งาน", announcements: "ข่าวสาร", audit: "ประวัติการใช้งาน", settings: "ตั้งค่า" };

export function Breadcrumb() {
  const [section, detail, action] = usePathname().split("/").filter(Boolean);
  const crumbs = [{ label: "ภาพรวม", href: "/" }];
  if (section && SECTIONS[section]) crumbs.push({ label: SECTIONS[section], href: `/${section}` });
  if (detail === "new") crumbs.push({ label: "เพิ่มใหม่", href: "" });
  else if (detail) {
    crumbs.push({ label: "รายละเอียด", href: action ? `/${section}/${detail}` : "" });
    if (action === "edit") crumbs.push({ label: "แก้ไข", href: "" });
  }

  return (
    <nav aria-label="เส้นทางหน้า" className={s.crumbs}>
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <span key={c.label} className={s.crumb}>
            {i > 0 && <ChevronRight size={14} className={s.sep} />}
            {last || !c.href ? <span aria-current={last ? "page" : undefined} className={last ? s.current : undefined}>{c.label}</span> : <Link href={c.href}>{c.label}</Link>}
          </span>
        );
      })}
    </nav>
  );
}

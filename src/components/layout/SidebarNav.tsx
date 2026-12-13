"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, CalendarHeart, Banknote, FileSpreadsheet, CalendarOff, FileText, LayoutDashboard, ClipboardList, FileSignature, Megaphone, Settings, ScrollText, Users, Fingerprint, Sparkles } from "lucide-react";
import { cx } from "@/lib/cx";
import s from "./Sidebar.module.css";

const items = [
  { href: "/", label: "ภาพรวม", icon: LayoutDashboard },
  { href: "/employees", label: "พนักงาน", icon: Users },
  { href: "/attendance", label: "การลงเวลา", icon: CalendarCheck },
  { href: "/leave", label: "ใบลา", icon: CalendarOff },
  { href: "/requests", label: "คำขอ", icon: FileText },
  { href: "/tasks", label: "งาน", icon: ClipboardList },
  { href: "/payroll", label: "เงินเดือน", icon: Banknote },
  { href: "/reports", label: "รายงาน Excel", icon: FileSpreadsheet },
  { href: "/documents", label: "เอกสาร / หัวกระดาษ", icon: FileSignature },
  { href: "/announcements", label: "ข่าวสาร", icon: Megaphone },
  { href: "/ask-ai", label: "ถาม AI", icon: Sparkles },
  { href: "/scanners", label: "เครื่องสแกน", icon: Fingerprint },
  { href: "/holidays", label: "วันหยุดบริษัท", icon: CalendarHeart },
  { href: "/settings", label: "ตั้งค่า", icon: Settings },
];

export function SidebarNav({ pending = {}, isExecutive = false }: { pending?: Record<string, number>; isExecutive?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className={s.nav} aria-label="เมนูหลัก">
      <p className={s.navLabel}>เมนูหลัก</p>
      {[...items, ...(isExecutive ? [{ href: "/audit", label: "ประวัติการใช้งาน", icon: ScrollText }] : [])].map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className={cx(s.link, active && s.active)} title={label} aria-current={active ? "page" : undefined}>
            {active && <motion.span layoutId="nav-pill" className={s.pill} transition={{ type: "spring", stiffness: 520, damping: 42 }} />}
            <Icon size={18} />
            <span className={s.text}>{label}</span>
            {(pending[href] ?? 0) > 0 && <span className={s.count} aria-label={`รออนุมัติ ${pending[href]} รายการ`}>{pending[href]}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

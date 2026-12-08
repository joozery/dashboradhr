import { Building2, CalendarClock, Clock3, FileText, Plug, UserRound, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { cx } from "@/lib/cx";
import s from "./SettingsNav.module.css";

export type SettingsTab = "account" | "users" | "branches" | "leave" | "work" | "documents" | "integrations";
const ITEMS: { key: SettingsTab; label: string; hint: string; icon: LucideIcon }[] = [
  { key: "account", label: "บัญชีของฉัน", hint: "โปรไฟล์และรหัสผ่าน", icon: UserRound },
  { key: "users", label: "ผู้ใช้ dashboard", hint: "ผู้ที่เข้าระบบได้", icon: Users },
  { key: "branches", label: "สาขา", hint: "ชื่อและอัตราค่าคอม", icon: Building2 },
  { key: "leave", label: "สิทธิ์วันลา", hint: "จำนวนวันลาต่อปี", icon: CalendarClock },
  { key: "work", label: "เวลาทำงาน / OT", hint: "เวลาเข้า-ออกงาน อัตรา OT", icon: Clock3 },
  { key: "documents", label: "เอกสาร / หัวกระดาษ", hint: "ลายเซ็น หนังสือรับรอง สลิป", icon: FileText },
  { key: "integrations", label: "เชื่อมต่อ / API", hint: "AI, Push, เครื่องสแกน", icon: Plug },
];

export function SettingsNav({ active, counts, isExecutive = false }: { active: SettingsTab; counts: Partial<Record<SettingsTab, number>>; isExecutive?: boolean }) {
  return (
    <nav className={s.nav} aria-label="หมวดการตั้งค่า">
      {ITEMS.filter((i) => i.key !== "integrations" || isExecutive).map(({ key, label, hint, icon: Icon }) => (
        <Link key={key} href={key === "account" ? "/settings" : `/settings?tab=${key}`} className={cx(s.item, active === key && s.active)} aria-current={active === key ? "page" : undefined}>
          <span className={s.icon}><Icon size={18} /></span>
          <span className={s.text}><span className={s.label}>{label}</span><span className={s.hint}>{hint}</span></span>
          {counts[key] !== undefined && <span className={s.count}>{counts[key]}</span>}
        </Link>
      ))}
    </nav>
  );
}

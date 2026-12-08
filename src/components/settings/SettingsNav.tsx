import { Building2, CalendarClock, Clock3, UserRound, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { cx } from "@/lib/cx";
import s from "./SettingsNav.module.css";

export type SettingsTab = "account" | "users" | "branches" | "leave" | "work";
const ITEMS: { key: SettingsTab; label: string; hint: string; icon: LucideIcon }[] = [
  { key: "account", label: "บัญชีของฉัน", hint: "โปรไฟล์และรหัสผ่าน", icon: UserRound },
  { key: "users", label: "ผู้ใช้ dashboard", hint: "ผู้ที่เข้าระบบได้", icon: Users },
  { key: "branches", label: "สาขา", hint: "ชื่อและอัตราค่าคอม", icon: Building2 },
  { key: "leave", label: "สิทธิ์วันลา", hint: "จำนวนวันลาต่อปี", icon: CalendarClock },
  { key: "work", label: "เวลาทำงาน / OT", hint: "เวลาเข้า-ออกงาน อัตรา OT", icon: Clock3 },
];

export function SettingsNav({ active, counts }: { active: SettingsTab; counts: Partial<Record<SettingsTab, number>> }) {
  return (
    <nav className={s.nav} aria-label="หมวดการตั้งค่า">
      {ITEMS.map(({ key, label, hint, icon: Icon }) => (
        <Link key={key} href={key === "account" ? "/settings" : `/settings?tab=${key}`} className={cx(s.item, active === key && s.active)} aria-current={active === key ? "page" : undefined}>
          <span className={s.icon}><Icon size={18} /></span>
          <span className={s.text}><span className={s.label}>{label}</span><span className={s.hint}>{hint}</span></span>
          {counts[key] !== undefined && <span className={s.count}>{counts[key]}</span>}
        </Link>
      ))}
    </nav>
  );
}

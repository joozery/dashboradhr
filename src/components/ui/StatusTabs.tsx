import Link from "next/link";
import { cx } from "@/lib/cx";
import type { LeaveStatus } from "@/lib/config";
import s from "./StatusTabs.module.css";

type Counts = { all: number; pending: number; approved: number; rejected: number };
const TABS: { key: LeaveStatus | "all"; label: string }[] = [
  { key: "all", label: "ทั้งหมด" },
  { key: "pending", label: "รออนุมัติ" },
  { key: "approved", label: "อนุมัติแล้ว" },
  { key: "rejected", label: "ไม่อนุมัติ" },
];

/** Pending/approved/rejected tabs as plain links so the filter lives in the URL. `keep` carries the other filters over. */
export function StatusTabs({ basePath, active, counts, keep }: { basePath: string; active: LeaveStatus | "all"; counts: Counts; keep: Record<string, string | undefined> }) {
  const href = (key: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(keep)) if (v) p.set(k, v);
    if (key !== "all") p.set("status", key);
    const q = p.toString();
    return q ? `${basePath}?${q}` : basePath;
  };
  return (
    <nav className={s.tabs} aria-label="สถานะ">
      {TABS.map((t) => (
        <Link key={t.key} href={href(t.key)} className={cx(s.tab, active === t.key && s.active)} aria-current={active === t.key ? "page" : undefined}>
          {t.label}<span className={s.n}>{counts[t.key]}</span>
        </Link>
      ))}
    </nav>
  );
}

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { addDays, bangkokDate } from "@/lib/format";
import { DateJump } from "./DateJump";
import s from "./DateNav.module.css";

/** Previous / next day, a date picker and "today". `keep` are the other URL filters to carry over. */
export function DateNav({ date, keep }: { date: string; keep: Record<string, string | undefined> }) {
  const today = bangkokDate();
  const href = (d: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(keep)) if (v) p.set(k, v);
    if (d !== today) p.set("date", d);
    const q = p.toString();
    return q ? `/attendance?${q}` : "/attendance";
  };
  return (
    <div className={s.nav}>
      <div className={s.group}>
        <Link href={href(addDays(date, -1))} className={s.arrow} aria-label="วันก่อนหน้า"><ChevronLeft size={18} /></Link>
        <div className={s.form}><DateJump date={date} today={today} keep={keep} /></div>
        <Link href={href(addDays(date, 1))} className={s.arrow} aria-label="วันถัดไป"><ChevronRight size={18} /></Link>
      </div>
      {date !== today && <Link href={href(today)} className={s.today}>กลับไปวันนี้</Link>}
    </div>
  );
}

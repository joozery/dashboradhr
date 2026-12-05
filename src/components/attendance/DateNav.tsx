import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { addDays, bangkokDate } from "@/lib/format";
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
        <form method="get" className={s.form}>
          {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
          <CalendarDays size={16} className={s.icon} />
          <input type="date" name="date" defaultValue={date} className={s.input} aria-label="เลือกวันที่" />
          <button className={s.go}>ดู</button>
        </form>
        <Link href={href(addDays(date, 1))} className={s.arrow} aria-label="วันถัดไป"><ChevronRight size={18} /></Link>
      </div>
      {date !== today && <Link href={href(today)} className={s.today}>กลับไปวันนี้</Link>}
    </div>
  );
}

import { ChevronLeft, ChevronRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { addDays, bangkokDate } from "@/lib/format";
import s from "./DateNav.module.css";

export function DateNav({ date }: { date: string }) {
  const today = bangkokDate();
  return (
    <div className={s.nav}>
      <ButtonLink href={`/attendance?date=${addDays(date, -1)}`} variant="secondary" size="sm" aria-label="วันก่อนหน้า"><ChevronLeft size={16} /></ButtonLink>
      <form method="get" className={s.form}>
        <input type="date" name="date" defaultValue={date} className={s.input} aria-label="เลือกวันที่" />
        <button className={s.go}>ดู</button>
      </form>
      <ButtonLink href={`/attendance?date=${addDays(date, 1)}`} variant="secondary" size="sm" aria-label="วันถัดไป"><ChevronRight size={16} /></ButtonLink>
      {date !== today && <ButtonLink href="/attendance" variant="ghost" size="sm">วันนี้</ButtonLink>}
    </div>
  );
}

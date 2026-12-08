import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { bangkokDate } from "@/lib/format";
import { cx } from "@/lib/cx";
import { DeleteHolidayButton } from "./DeleteHolidayButton";
import { HolidayDialog, type HolidayRow } from "./HolidayDialog";
import s from "./HolidayList.module.css";

const noon = (d: string) => new Date(`${d}T12:00:00+07:00`);
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => noon(d).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", ...o });
export const daysUntil = (date: string, today = bangkokDate()) => Math.round((noon(date).getTime() - noon(today).getTime()) / 86400e3);

export function HolidayList({ holidays, canEdit, year }: { holidays: HolidayRow[]; canEdit: boolean; year: number }) {
  if (holidays.length === 0) {
    return <div className={s.month}><EmptyState title={`ยังไม่ได้กำหนดวันหยุดบริษัท ปี ${year + 543}`} description={canEdit ? "กดปุ่ม “เพิ่มวันหยุด” ด้านบนเพื่อเริ่มกำหนด" : undefined} /></div>;
  }
  const today = bangkokDate();
  const nextDate = holidays.find((h) => h.date >= today)?.date;
  const groups = new Map<string, HolidayRow[]>();
  for (const h of holidays) groups.set(h.date.slice(0, 7), [...(groups.get(h.date.slice(0, 7)) ?? []), h]);

  return (
    <div className={s.months}>
      {[...groups].map(([ym, rows]) => (
        <section key={ym} className={s.month} aria-label={fmt(`${ym}-01`, { month: "long", year: "numeric" })}>
          <header className={s.monthHead}>
            <h2 className={s.monthName}>{fmt(`${ym}-01`, { month: "long", year: "numeric" })}</h2>
            <span className={s.monthCount}>{rows.length} วัน</span>
          </header>
          <ul className={s.list}>
            {rows.map((h) => {
              const diff = daysUntil(h.date, today);
              const past = diff < 0;
              return (
                <li key={h.date} className={cx(s.row, past && s.past, h.date === nextDate ? s.next : !past && s.upcoming)}>
                  <div className={s.tile} aria-hidden><b>{Number(h.date.slice(8))}</b><span>{fmt(h.date, { month: "short" })}</span></div>
                  <div>
                    <p className={s.name}>{h.name}</p>
                    <p className={s.sub}>{fmt(h.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
                  </div>
                  <div className={s.status}>
                    {diff === 0 ? <Badge tone="success">วันนี้</Badge> : past ? <Badge>ผ่านไปแล้ว</Badge> : <Badge tone={h.date === nextDate ? "warning" : "info"}>อีก {diff} วัน</Badge>}
                  </div>
                  {canEdit && <div className={s.actions}><HolidayDialog holiday={h} /><DeleteHolidayButton date={h.date} name={h.name} /></div>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

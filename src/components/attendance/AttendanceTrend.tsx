import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { cx } from "@/lib/cx";
import { shortThaiDate, shortWeekday } from "@/lib/format";
import type { TrendDay } from "@/lib/queries";
import s from "./AttendanceTrend.module.css";

/** 7-day stacked bars of on-time / late / missing. Each bar links to that day. */
export function AttendanceTrend({ days, active, hrefFor }: { days: TrendDay[]; active: string; hrefFor: (date: string) => string }) {
  const max = Math.max(1, ...days.map((d) => d.working));
  return (
    <Card title="7 วันล่าสุด" description="สัดส่วนการลงเวลาของพนักงานที่ต้องทำงานในแต่ละวัน (กดที่แท่งเพื่อดูวันนั้น)">
      <div className={s.chart} role="list">
        {days.map((d) => {
          const label = `${shortThaiDate(d.date)}: ตรงเวลา ${d.onTime} · สาย ${d.late} · ไม่พบการลงเวลา ${d.missing}${d.leave ? ` · ลา ${d.leave}` : ""}`;
          return (
            <Link key={d.date} href={hrefFor(d.date)} className={cx(s.day, d.date === active && s.active)} title={label} aria-label={label} role="listitem">
              <span className={s.total}>{d.working}</span>
              <span className={s.bar} style={{ height: `${(d.working / max) * 100}%` }}>
                {d.missing > 0 && <span className={s.missing} style={{ flexGrow: d.missing }} />}
                {d.late > 0 && <span className={s.late} style={{ flexGrow: d.late }} />}
                {d.onTime > 0 && <span className={s.onTime} style={{ flexGrow: d.onTime }} />}
                {d.working === 0 && <span className={s.empty} />}
              </span>
              <span className={s.name}>{shortWeekday(d.date)}</span>
              <span className={s.date}>{shortThaiDate(d.date)}</span>
            </Link>
          );
        })}
      </div>
      <ul className={s.legend}>
        <li><i className={s.onTime} />ตรงเวลา</li><li><i className={s.late} />สาย</li><li><i className={s.missing} />ไม่พบการลงเวลา</li>
      </ul>
    </Card>
  );
}

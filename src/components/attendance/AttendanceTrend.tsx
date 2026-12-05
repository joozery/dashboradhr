import { GrowIn } from "@/components/motion/GrowIn";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { cx } from "@/lib/cx";
import { shortThaiDate, shortWeekday, thaiDate } from "@/lib/format";
import type { TrendDay } from "@/lib/queries";
import Link from "next/link";
import s from "./AttendanceTrend.module.css";

export const TREND_RANGES = [7, 14, 30] as const;
const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);
const TICKS = [100, 75, 50, 25, 0];

type Props = {
  days: TrendDay[];
  active: string;
  today: string;
  range: number;
  hrefForDay: (date: string) => string;
  hrefForRange: (range: number) => string;
};

/** Attendance rate over time. Every bar is 100% of that day's working staff, split by status. */
export function AttendanceTrend({ days, active, today, range, hrefForDay, hrefForRange }: Props) {
  const total = days.reduce((a, d) => ({ working: a.working + d.working, onTime: a.onTime + d.onTime, late: a.late + d.late }), { working: 0, onTime: 0, late: 0 });
  const workDays = days.filter((d) => d.working > 0).length;
  const kpis = [
    { label: "ลงเวลาเฉลี่ย", value: total.working ? `${pct(total.onTime + total.late, total.working)}%` : "–", hint: "ของพนักงานที่ต้องทำงาน" },
    { label: "มาตรงเวลา", value: total.working ? `${pct(total.onTime, total.working)}%` : "–", hint: `${total.onTime} ครั้ง` },
    { label: "มาสายเฉลี่ย", value: workDays ? (total.late / workDays).toFixed(1) : "–", hint: "คนต่อวัน" },
  ];
  const compact = days.length > 14;

  return (
    <Card
      title="แนวโน้มการลงเวลา"
      description="สัดส่วนสถานะของพนักงานที่ต้องทำงานในแต่ละวัน · กดที่แท่งเพื่อดูรายละเอียดของวันนั้น"
      action={<Tabs label="ช่วงเวลา" active={String(range)} items={TREND_RANGES.map((r) => ({ key: String(r), label: `${r} วัน`, href: hrefForRange(r) }))} />}
    >
      <dl className={s.kpis}>
        {kpis.map((k) => (
          <div key={k.label} className={s.kpi}><dt>{k.label}</dt><dd>{k.value}</dd><span>{k.hint}</span></div>
        ))}
      </dl>

      <div className={s.plot}>
        <div className={s.axis} aria-hidden>{TICKS.map((t) => <span key={t} style={{ bottom: `${t}%` }}>{t}%</span>)}</div>
        <div className={s.area}>
          {TICKS.map((t) => <i key={t} className={cx(s.grid, t === 0 && s.base)} style={{ bottom: `${t}%` }} aria-hidden />)}
          <div className={s.cols} style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }} role="list">
            {days.map((d, i) => {
              const checked = d.onTime + d.late;
              const rate = pct(checked, d.working);
              const idle = d.working === 0;
              return (
                <Link key={d.date} href={hrefForDay(d.date)} role="listitem" className={cx(s.col, d.date === active && s.active, d.date === today && s.today)} aria-label={`${shortThaiDate(d.date)} ลงเวลา ${rate}%`}>
                  <span className={s.tip} role="tooltip">
                    <strong>{thaiDate(d.date)}</strong>
                    {idle ? <span className={s.muted}>ไม่มีพนักงานที่ต้องทำงาน</span> : (
                      <>
                        <span className={s.row}><i className={s.onTime} />ตรงเวลา<b>{d.onTime}</b></span>
                        <span className={s.row}><i className={s.late} />สาย<b>{d.late}</b></span>
                        <span className={s.row}><i className={s.missing} />ไม่พบการลงเวลา<b>{d.missing}</b></span>
                        <span className={cx(s.row, s.sum)}>ลงเวลา<b>{rate}% ({checked}/{d.working})</b></span>
                      </>
                    )}
                    {(d.leave > 0 || d.dayOff > 0) && <span className={s.muted}>{[d.leave > 0 && `ลา ${d.leave}`, d.dayOff > 0 && `หยุด ${d.dayOff}`].filter(Boolean).join(" · ")}</span>}
                  </span>
                  <GrowIn delay={0.05 + i * (compact ? 0.012 : 0.05)} className={cx(s.bar, idle && s.idle)}>
                    {!idle && (
                      <>
                        {d.missing > 0 && <span className={s.missing} style={{ flexGrow: d.missing }} />}
                        {d.late > 0 && <span className={s.late} style={{ flexGrow: d.late }} />}
                        {d.onTime > 0 && <span className={s.onTime} style={{ flexGrow: d.onTime }} />}
                      </>
                    )}
                  </GrowIn>
                  <span className={cx(s.label, compact && (i % 5 !== days.length % 5 ? s.hide : undefined))}>
                    <b>{shortWeekday(d.date)}</b>
                    <small>{shortThaiDate(d.date)}</small>
                  </span>
                  {d.date === today && <span className={s.nowDot} aria-hidden />}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <ul className={s.legend}>
        <li><i className={s.onTime} />ตรงเวลา</li><li><i className={s.late} />สาย</li><li><i className={s.missing} />ไม่พบการลงเวลา</li>
        <li className={s.note}>วันที่ไม่มีพนักงานต้องทำงานแสดงเป็นแท่งเทา</li>
      </ul>
    </Card>
  );
}

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import s from "./AttendanceToday.module.css";

type Summary = { onTime: number; late: number; missing: number; dayOff: number; leave: number };

const R = 70;
const C = 2 * Math.PI * R;

export function AttendanceToday({ summary, working }: { summary: Summary; working: number }) {
  const checkedIn = summary.onTime + summary.late;
  const rate = working > 0 ? Math.min(100, Math.round((checkedIn / working) * 100)) : 0;
  const parts = [
    { label: "ตรงเวลา", value: summary.onTime, color: "#22c55e" },
    { label: "สาย", value: summary.late, color: "#f59e0b" },
    { label: "ยังไม่ลงเวลา", value: summary.missing, color: "#ef4444" },
  ];
  let offset = 0;
  return (
    <section className={s.hero} aria-label="สรุปการลงเวลาวันนี้">
      <div className={s.ring} role="img" aria-label={`ลงเวลาแล้ว ${rate}%`}>
        <svg width="168" height="168" viewBox="0 0 168 168">
          <circle cx="84" cy="84" r={R} fill="none" stroke="rgb(255 255 255 / .12)" strokeWidth="14" />
          {working > 0 && parts.map((p) => {
            const len = (p.value / working) * C;
            const el = p.value > 0 ? <circle key={p.label} cx="84" cy="84" r={R} fill="none" stroke={p.color} strokeWidth="14" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-offset} strokeLinecap="butt" /> : null;
            offset += len;
            return el;
          })}
        </svg>
        <div className={s.ringText}><strong>{rate}%</strong><span>ลงเวลาแล้ว</span></div>
      </div>
      <div className={s.body}>
        <h2>การลงเวลาวันนี้ · <em>{checkedIn} จาก {working} คน</em></h2>
        <p className={s.sub}>ไม่นับวันหยุด {summary.dayOff} คน และลา {summary.leave} คน</p>
        <ul className={s.legend}>
          {parts.map((p) => (
            <li key={p.label}><span className={s.label}><span className={s.dot} style={{ background: p.color }} />{p.label}</span><strong>{p.value}</strong></li>
          ))}
        </ul>
        <Link className={s.link} href="/attendance">ดูการลงเวลาทั้งหมด <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, Users, UserRoundCheck, Wallet } from "lucide-react";
import { AttendanceToday } from "@/components/overview/AttendanceToday";
import { BranchHeadcount } from "@/components/overview/BranchHeadcount";
import { OvertimeCard } from "@/components/overview/OvertimeCard";
import { RuleAlerts } from "@/components/overview/RuleAlerts";
import { LeaveAlerts } from "@/components/overview/LeaveAlerts";
import { MissingList } from "@/components/overview/MissingList";
import { requireUser } from "@/lib/auth";
import { getWorkSettings } from "@/lib/work-settings";
import { bangkokDate, baht, thaiDate } from "@/lib/format";
import { getAttendance, getHeadcountByBranch, getLeaveAlerts, getOvertimeStats, getRuleAlerts } from "@/lib/queries";
import s from "./overview.module.css";

export default async function OverviewPage() {
  const user = await requireUser();
  const today = bangkokDate();
  const [attendance, headcount, leaveAlerts, ruleAlerts, otStats, work] = await Promise.all([getAttendance(today), getHeadcountByBranch(), getLeaveAlerts(), getRuleAlerts(), getOvertimeStats(), getWorkSettings()]);
  const { summary, working } = attendance;
  const checkedIn = summary.onTime + summary.late;
  const attendanceRate = working > 0 ? Math.min(100, Math.round((checkedIn / working) * 100)) : 0;
  const missing = attendance.items.filter((item) => item.status === "missing");

  return (
    <div className={s.overview}>
      <header className={s.pageHeader}>
        <div>
          <p className={s.eyebrow}>TYRE SPACE / HR OVERVIEW</p>
          <h1>สวัสดี, {user.name}</h1>
          <p className={s.intro}>ภาพรวมทีมงานและสิ่งที่ควรติดตามในวันนี้</p>
        </div>
        <div className={s.date}><CalendarDays size={17} aria-hidden="true" />{thaiDate(today)}</div>
      </header>

      <section className={s.hero} aria-labelledby="attendance-heading">
        <div className={s.heroContent}>
          <h2 id="attendance-heading">สรุปการลงเวลาวันนี้<br /><span>{checkedIn} จาก {working} คน</span></h2>
          <div className={s.heroFooter}>
            <span className={s.heroRate}>{attendanceRate}% ลงเวลาแล้ว</span>
            <Link className={s.heroLink} href="/attendance">ดูการลงเวลาทั้งหมด <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      <section className={s.metrics} aria-label="ตัวเลขสำคัญ">
        <div className={s.metric}>
          <span className={`${s.metricIcon} ${s.yellow}`}><Users size={21} aria-hidden="true" /></span>
          <p>พนักงานทั้งหมด</p>
          <strong>{headcount.total}<small> คน</small></strong>
          <span className={s.metricHint}>พนักงานที่ยังทำงานอยู่</span>
        </div>
        <div className={s.metric}>
          <span className={`${s.metricIcon} ${s.green}`}><UserRoundCheck size={21} aria-hidden="true" /></span>
          <p>มาตรงเวลา</p>
          <strong>{summary.onTime}<small> คน</small></strong>
          <span className={s.metricHint}>จาก {working} คนที่มีกำหนดทำงาน</span>
        </div>
        <div className={s.metric}>
          <span className={`${s.metricIcon} ${s.orange}`}><Clock3 size={21} aria-hidden="true" /></span>
          <p>มาสายวันนี้</p>
          <strong>{summary.late}<small> คน</small></strong>
          <span className={s.metricHint}>เข้างานหลัง {work.shiftStart}</span>
        </div>
        <div className={s.metric}>
          <span className={`${s.metricIcon} ${s.blue}`}><Wallet size={21} aria-hidden="true" /></span>
          <p>ฐานเงินเดือนรวม</p>
          <strong className={s.money}>฿{baht(headcount.payroll)}</strong>
          <span className={s.metricHint}>ต่อเดือน รวมเงินประจำตำแหน่ง</span>
        </div>
      </section>

      <div className={s.sectionHeading}>
        <div>
          <p className={s.eyebrow}>DAILY OPERATIONS</p>
          <h2>ติดตามงานวันนี้</h2>
        </div>
        <Link href="/employees">ดูพนักงานทั้งหมด <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className={s.grid}>
        <div className={s.stack}>
          <AttendanceToday summary={summary} working={working} />
          <BranchHeadcount branches={headcount.branches} />
        </div>
        <div className={s.stack}>
          <MissingList rows={missing} />
          <RuleAlerts alerts={ruleAlerts} />
          <OvertimeCard stats={otStats} />
          <LeaveAlerts alerts={leaveAlerts} />
        </div>
      </div>
    </div>
  );
}

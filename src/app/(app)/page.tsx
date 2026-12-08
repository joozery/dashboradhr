import Link from "next/link";
import { ArrowUpRight, CalendarCheck, ClipboardList, Clock3, UserRoundCheck, UserRoundX, Users, Wallet } from "lucide-react";
import { AttendanceToday } from "@/components/overview/AttendanceToday";
import { BranchHeadcount } from "@/components/overview/BranchHeadcount";
import { OvertimeCard } from "@/components/overview/OvertimeCard";
import { RuleAlerts } from "@/components/overview/RuleAlerts";
import { LeaveAlerts } from "@/components/overview/LeaveAlerts";
import { MissingList } from "@/components/overview/MissingList";
import { requireUser } from "@/lib/auth";
import { canSeeSalary, MASK } from "@/lib/permissions";
import { getWorkSettings } from "@/lib/work-settings";
import { bangkokDate, baht } from "@/lib/format";
import { getAttendance, getHeadcountByBranch, getLeaveAlerts, getOvertimeStats, getRuleAlerts } from "@/lib/queries";
import s from "./overview.module.css";

const greeting = () => {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", hour12: false }).format(new Date()));
  return h < 12 ? "สวัสดีตอนเช้า" : h < 17 ? "สวัสดีตอนบ่าย" : "สวัสดีตอนเย็น";
};

export default async function OverviewPage() {
  const user = await requireUser();
  const today = bangkokDate();
  const [attendance, headcount, leaveAlerts, ruleAlerts, otStats, work] = await Promise.all([getAttendance(today), getHeadcountByBranch(), getLeaveAlerts(), getRuleAlerts(), getOvertimeStats(), getWorkSettings()]);
  const showSalary = await canSeeSalary(user.role);
  const { summary, working } = attendance;
  const missing = attendance.items.filter((item) => item.status === "missing");

  const kpis = [
    { icon: Users, tone: s.yellow, label: "พนักงานทั้งหมด", value: headcount.total, unit: "คน", hint: "ที่ยังทำงานอยู่" },
    { icon: UserRoundCheck, tone: s.green, label: "มาตรงเวลา", value: summary.onTime, unit: "คน", hint: `จาก ${working} คนที่ต้องทำงาน` },
    { icon: Clock3, tone: s.orange, label: "มาสาย", value: summary.late, unit: "คน", hint: `เข้างานหลัง ${work.shiftStart}` },
    { icon: UserRoundX, tone: s.red, label: "ยังไม่ลงเวลา", value: summary.missing, unit: "คน", hint: "ต้องติดตามวันนี้" },
    { icon: Wallet, tone: s.blue, label: "ฐานเงินเดือนรวม", value: showSalary ? `฿${baht(headcount.payroll)}` : MASK, unit: "", hint: "ต่อเดือน" },
  ];

  return (
    <div className={s.overview}>
      <header className={s.pageHeader}>
        <div>
          <p className={s.eyebrow}>TYRE SPACE · HR OVERVIEW</p>
          <h1>{greeting()}, {user.name}</h1>
          <p className={s.intro}>ภาพรวมทีมงานและสิ่งที่ควรติดตามในวันนี้</p>
        </div>
        <nav className={s.quick} aria-label="ทางลัด">
          <Link href="/attendance"><CalendarCheck size={16} aria-hidden="true" />การลงเวลา</Link>
          <Link href="/requests?status=pending"><ClipboardList size={16} aria-hidden="true" />คำขอรออนุมัติ</Link>
          <Link className={s.primary} href="/employees">พนักงานทั้งหมด <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </nav>
      </header>

      <section className={s.kpis} aria-label="ตัวเลขสำคัญ">
        {kpis.map(({ icon: Icon, tone, label, value, unit, hint }) => (
          <div key={label} className={s.kpi}>
            <span className={`${s.kpiIcon} ${tone}`}><Icon size={20} aria-hidden="true" /></span>
            <div className={s.kpiBody}>
              <p>{label}</p>
              <strong>{value}{unit && <small> {unit}</small>}</strong>
              <span>{hint}</span>
            </div>
          </div>
        ))}
      </section>

      <div className={s.rowA}>
        <AttendanceToday summary={summary} working={working} />
        <MissingList rows={missing} />
      </div>

      <div className={s.rowB}>
        <RuleAlerts alerts={ruleAlerts} />
        <div className={s.stack}>
          <BranchHeadcount branches={headcount.branches} total={headcount.total} />
          <OvertimeCard stats={otStats} />
          <LeaveAlerts alerts={leaveAlerts} />
        </div>
      </div>
    </div>
  );
}

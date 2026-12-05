import { Clock, UserCheck, Users, Wallet } from "lucide-react";
import { AttendanceToday } from "@/components/overview/AttendanceToday";
import { BranchHeadcount } from "@/components/overview/BranchHeadcount";
import { MissingList } from "@/components/overview/MissingList";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatGrid } from "@/components/ui/StatGrid";
import { requireUser } from "@/lib/auth";
import { SHIFT_START } from "@/lib/config";
import { bangkokDate, baht, thaiDate } from "@/lib/format";
import { getAttendance, getHeadcountByBranch } from "@/lib/queries";
import s from "./overview.module.css";

export default async function OverviewPage() {
  const user = await requireUser();
  const today = bangkokDate();
  const [attendance, headcount] = await Promise.all([getAttendance(today), getHeadcountByBranch()]);
  const { summary, working } = attendance;
  const checkedIn = summary.onTime + summary.late;

  return (
    <>
      <PageHeader title={`สวัสดี ${user.name}`} description={`ภาพรวมประจำวัน · ${thaiDate(today)}`} />
      <StatGrid>
        <StatCard icon={Users} tone="brand" label="พนักงานทั้งหมด" value={headcount.total} hint="ที่ยังทำงานอยู่" />
        <StatCard icon={UserCheck} tone="success" label="ลงเวลาแล้ววันนี้" value={`${checkedIn}/${working}`} hint="ไม่นับพนักงานที่หยุด" />
        <StatCard icon={Clock} tone="warning" label="มาสาย" value={summary.late} hint={`เข้างานหลัง ${SHIFT_START}`} />
        <StatCard icon={Wallet} label="ฐานเงินเดือนรวม" value={`฿${baht(headcount.payroll)}`} hint="ต่อเดือน (รวมเงินประจำตำแหน่ง)" />
      </StatGrid>
      <div className={s.grid}>
        <div className={s.stack}>
          <AttendanceToday summary={summary} working={working} />
          <BranchHeadcount branches={headcount.branches} />
        </div>
        <MissingList rows={attendance.items.filter((i) => i.status === "missing")} />
      </div>
    </>
  );
}

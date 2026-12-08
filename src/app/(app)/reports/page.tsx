import { CalendarCheck, CalendarClock, CalendarOff, Download, FileText, Banknote, FileSpreadsheet, type LucideIcon } from "lucide-react";
import { MonthNav } from "@/components/payroll/MonthNav";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { bangkokDate, isMonth, thaiMonth } from "@/lib/format";
import { canSeeSalary } from "@/lib/permissions";
import { REPORTS, type ReportKey } from "@/lib/report-sheets";
import s from "./reports.module.css";

export const metadata = { title: "รายงาน | HR Dashboard" };
const ICONS: Record<ReportKey, LucideIcon> = { attendance: CalendarCheck, daily: CalendarClock, leave: CalendarOff, requests: FileText, payroll: Banknote };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await requireUser();
  const { month: raw } = await searchParams;
  const current = bangkokDate().slice(0, 7);
  const month = isMonth(raw) && raw <= current ? raw : current;
  const seesPay = await canSeeSalary(user.role);
  const keys = (Object.keys(REPORTS) as ReportKey[]).filter((k) => k !== "payroll" || seesPay);

  return (
    <>
      <PageHeader title="รายงานรายเดือน" description="ดาวน์โหลดข้อมูลของแต่ละเดือนเป็นไฟล์ Excel" actions={<MonthNav month={month} basePath="/reports" />} />
      <Card title={`ทั้งเดือน ${thaiMonth(month)}`} description={`รวม ${keys.length} ชีตในไฟล์เดียว: ${keys.map((k) => REPORTS[k].label).join(" · ")}`}
        action={<ButtonLink href={`/reports/export?month=${month}`} variant="primary" external download><FileSpreadsheet size={16} />ดาวน์โหลดทั้งหมด</ButtonLink>}>
        <div className={s.grid}>
          {keys.map((k) => {
            const Icon = ICONS[k];
            return (
              <div key={k} className={s.item}>
                <span className={s.icon}><Icon size={20} /></span>
                <div className={s.text}><strong>{REPORTS[k].label}</strong><span>{REPORTS[k].description}</span></div>
                <ButtonLink href={`/reports/export?month=${month}&type=${k}`} variant="secondary" size="sm" external download><Download size={14} />Excel</ButtonLink>
              </div>
            );
          })}
        </div>
      </Card>
      <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>ทุกครั้งที่ดาวน์โหลดจะบันทึกลง Audit Log{seesPay ? "" : " · ข้อมูลเงินเดือนไม่รวมในรายงาน เพราะผู้บริหารปิดสิทธิ์การมองเห็นไว้"}</p>
    </>
  );
}

import { AlertTriangle, Banknote, Lock, ShieldPlus, Wallet } from "lucide-react";
import { canManage } from "@/lib/config";
import { CloseMonthBar } from "@/components/payroll/CloseMonthBar";
import { MonthNav } from "@/components/payroll/MonthNav";
import { PayrollTable } from "@/components/payroll/PayrollTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatGrid } from "@/components/ui/StatGrid";
import { requireUser } from "@/lib/auth";
import { baht, bangkokDate, isMonth, thaiMonth } from "@/lib/format";
import { getPayroll, payrollTotals } from "@/lib/queries";
import s from "./payroll.module.css";

export default async function PayrollPage({ searchParams }: PageProps<"/payroll">) {
  const user = await requireUser();
  const { month: raw } = await searchParams;
  const current = bangkokDate().slice(0, 7);
  const month = isMonth(raw) && raw <= current ? raw : current;

  const { rows, closed, noPunchData } = await getPayroll(month);
  const totals = payrollTotals(rows);
  const canEdit = canManage(user.role) && !closed;

  return (
    <>
      <PageHeader
        title="เงินเดือน"
        description={`สุทธิ = เงินเดือน + ค่าตำแหน่ง + ค่าคอม + รายได้อื่น − ประกันสังคม − เบิกล่วงหน้า − หักขาดงาน − หักอื่นๆ`}
        actions={<MonthNav month={month} />}
      />
      {closed && (
        <p className={s.banner} data-tone="ok"><Lock size={16} />ปิดงวด {thaiMonth(month)} แล้วเมื่อ {closed.at.slice(0, 10)} โดย {closed.by} · ตัวเลขด้านล่างเป็นสลิปที่บันทึกไว้</p>
      )}
      {noPunchData && (
        <p className={s.banner} data-tone="warn"><AlertTriangle size={16} />เดือนนี้ยังไม่มีข้อมูลลงเวลาเลย ระบบจึงไม่หักขาดงานอัตโนมัติ หากต้องหัก ให้ระบุจำนวนวันขาดเองที่ปุ่ม &ldquo;ปรับปรุง&rdquo; ของแต่ละคน</p>
      )}
      <StatGrid>
        <StatCard icon={Banknote} tone="brand" label="จ่ายสุทธิรวม" value={`฿${baht(totals.net)}`} hint={`${rows.length} คน`} />
        <StatCard icon={Wallet} label="รายได้รวมก่อนหัก" value={`฿${baht(totals.earnings)}`} />
        <StatCard icon={ShieldPlus} label="ประกันสังคมรวม" value={`฿${baht(totals.sso)}`} hint="ส่วนของลูกจ้าง 5%" />
        <StatCard icon={Wallet} tone="warning" label="เบิกล่วงหน้ารวม" value={`฿${baht(totals.advances)}`} hint="อนุมัติแล้วในเดือนนี้" />
      </StatGrid>
      <div className={s.toolbar}><CloseMonthBar month={month} closed={Boolean(closed)} canEdit={canManage(user.role)} /></div>
      <PayrollTable rows={rows} month={month} canEdit={canEdit} />
    </>
  );
}

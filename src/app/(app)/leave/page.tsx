import { CalendarCheck, CalendarClock, CalendarOff, Hourglass } from "lucide-react";
import { AddLeaveDialog } from "@/components/leave/AddLeaveDialog";
import { LeaveFilters } from "@/components/leave/LeaveFilters";
import { LeaveTable } from "@/components/leave/LeaveTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusTabs } from "@/components/ui/StatusTabs";
import { StatGrid } from "@/components/ui/StatGrid";
import { requireUser } from "@/lib/auth";
import { isLeaveType, type LeaveStatus, canManage } from "@/lib/config";
import { collections } from "@/lib/db";
import { getLeaves, getLeaveStats } from "@/lib/queries";

const one = (v: string | string[] | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const isStatus = (v: unknown): v is LeaveStatus => v === "pending" || v === "approved" || v === "rejected";

export default async function LeavePage({ searchParams }: PageProps<"/leave">) {
  const user = await requireUser();
  const sp = await searchParams;
  const status = one(sp.status);
  const type = one(sp.type);
  const q = one(sp.q);
  const filter = { status: isStatus(status) ? status : undefined, type: isLeaveType(type) ? type : undefined, q };

  const isHr = canManage(user.role);
  const [{ rows, counts }, stats, staff] = await Promise.all([
    getLeaves(filter),
    getLeaveStats(),
    isHr ? collections().then(({ employees }) => employees.find({ active: true }, { projection: { _id: 1, code: 1, prefix: 1, firstName: 1, lastName: 1 } }).sort({ code: 1 }).toArray()) : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHeader
        title="ใบลา"
        description={isHr ? "อนุมัติและติดตามการลาของพนักงานทุกสาขา" : "การลาของพนักงานทุกสาขา · โหมดดูอย่างเดียว"}
        actions={isHr ? <AddLeaveDialog employees={staff.map((e) => ({ id: e._id, label: `${e.code} · ${e.prefix}${e.firstName} ${e.lastName}` }))} /> : undefined}
      />
      <StatGrid>
        <StatCard icon={Hourglass} tone="warning" label="รออนุมัติ" value={stats.pending} hint="ใบลาที่รอการตัดสินใจ" />
        <StatCard icon={CalendarOff} tone="success" label="ลาอยู่วันนี้" value={stats.onLeaveToday} hint="อนุมัติแล้ว" />
        <StatCard icon={CalendarClock} label="วันลาเดือนนี้" value={stats.daysThisMonth} hint="เฉพาะที่อนุมัติแล้ว" />
        <StatCard icon={CalendarCheck} label="วันลาปีนี้" value={stats.daysThisYear} hint="เฉพาะที่อนุมัติแล้ว" />
      </StatGrid>
      <StatusTabs basePath="/leave" active={filter.status ?? "all"} counts={counts} keep={{ q, type: filter.type }} />
      <LeaveFilters values={{ q, type: filter.type, status: filter.status }} resultCount={rows.length} />
      <LeaveTable rows={rows} canDecide={isHr} />
    </>
  );
}

import { CalendarCheck, CalendarClock, CalendarOff, Hourglass } from "lucide-react";
import { Download, Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { LeaveFilters } from "@/components/leave/LeaveFilters";
import { LeaveTable } from "@/components/leave/LeaveTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusTabs } from "@/components/ui/StatusTabs";
import { StatGrid } from "@/components/ui/StatGrid";
import { requireUser } from "@/lib/auth";
import { isLeaveType, type LeaveStatus, canManage } from "@/lib/config";
import { getLeaves, getLeaveStats } from "@/lib/queries";
import { Pagination } from "@/components/ui/Pagination";
import { PAGE_SIZE, pageParam } from "@/lib/paging";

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
  const page = pageParam(sp.page);
  const [{ rows, counts, total }, stats] = await Promise.all([getLeaves(filter, { page, size: PAGE_SIZE }), getLeaveStats()]);

  return (
    <>
      <PageHeader
        title="ใบลา"
        description={isHr ? "อนุมัติและติดตามการลาของพนักงานทุกสาขา" : "การลาของพนักงานทุกสาขา · โหมดดูอย่างเดียว"}
        actions={<><ButtonLink href={`/leave/export?${new URLSearchParams(Object.entries({ status: filter.status, type: filter.type, q }).filter((e): e is [string, string] => Boolean(e[1]))).toString()}`} variant="secondary" external download><Download size={16} />ส่งออก Excel</ButtonLink>{isHr && <ButtonLink href="/leave/new" variant="primary"><Plus size={16} />บันทึกใบลา</ButtonLink>}</>}
      />
      <StatGrid>
        <StatCard icon={Hourglass} tone="warning" label="รออนุมัติ" value={stats.pending} hint="ใบลาที่รอการตัดสินใจ" />
        <StatCard icon={CalendarOff} tone="success" label="ลาอยู่วันนี้" value={stats.onLeaveToday} hint="อนุมัติแล้ว" />
        <StatCard icon={CalendarClock} label="วันลาเดือนนี้" value={stats.daysThisMonth} hint="เฉพาะที่อนุมัติแล้ว" />
        <StatCard icon={CalendarCheck} label="วันลาปีนี้" value={stats.daysThisYear} hint="เฉพาะที่อนุมัติแล้ว" />
      </StatGrid>
      <StatusTabs basePath="/leave" active={filter.status ?? "all"} counts={counts} keep={{ q, type: filter.type }} />
      <LeaveFilters values={{ q, type: filter.type, status: filter.status }} resultCount={total} />
      <LeaveTable rows={rows} canDecide={isHr} />
      <Pagination basePath="/leave" params={{ q, type: filter.type, status: filter.status }} page={page} total={total} size={PAGE_SIZE} />
    </>
  );
}

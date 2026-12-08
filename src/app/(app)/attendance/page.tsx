import { Clock, Download, UserCheck, UserX, Users } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { AttendanceFilters } from "@/components/attendance/AttendanceFilters";
import { AttendanceTable } from "@/components/attendance/AttendanceTable";
import { AttendanceTrend, TREND_RANGES } from "@/components/attendance/AttendanceTrend";
import { DateNav } from "@/components/attendance/DateNav";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatGrid } from "@/components/ui/StatGrid";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { bangkokDate, isDate, thaiDate } from "@/lib/format";
import { getAttendance, getAttendanceTrend, type AttendanceStatus } from "@/lib/queries";

export const metadata = { title: "การลงเวลา | HR Dashboard" };

const one = (v: string | string[] | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const STATUSES: AttendanceStatus[] = ["on-time", "late", "missing", "leave", "day-off"];
const STATUS_LABEL: Record<AttendanceStatus, string> = { "on-time": "ตรงเวลา", late: "สาย", missing: "ไม่พบการลงเวลา", leave: "ลา", "day-off": "วันหยุด" };

export default async function AttendancePage({ searchParams }: PageProps<"/attendance">) {
  await requireUser();
  const sp = await searchParams;
  const today = bangkokDate();
  const date = isDate(one(sp.date)) ? (one(sp.date) as string) : today;
  const q = one(sp.q);
  const branch = one(sp.branch);
  const status = STATUSES.find((st) => st === one(sp.status));
  const range = TREND_RANGES.find((r) => String(r) === one(sp.range)) ?? 7;

  const [att, trend] = await Promise.all([getAttendance(date), getAttendanceTrend(date, range)]);
  const { summary, working } = att;
  const checkedIn = summary.onTime + summary.late;
  const needle = q?.toLowerCase();
  const rows = att.items.filter(({ employee: e, status: st }) =>
    (!branch || e.branchId === branch) &&
    (!status || st === status) &&
    (!needle || [e.code, e.firstName, e.lastName, e.nickname].some((v) => v.toLowerCase().includes(needle))));

  // Builds a link to this page with some filters replaced; the date is omitted when it is today.
  const link = (over: Record<string, string | undefined>) => {
    const merged: Record<string, string | undefined> = { date: date === today ? undefined : date, q, branch, status, range: range === 7 ? undefined : String(range), ...over };
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const qs = p.toString();
    return qs ? `/attendance?${qs}` : "/attendance";
  };
  const inBranch = branch ? att.items.filter((i) => i.employee.branchId === branch) : att.items;
  const countOf = (st: AttendanceStatus) => inBranch.filter((i) => i.status === st).length;

  return (
    <>
      <PageHeader title="การลงเวลา" description={`${thaiDate(date)}${date === today ? " · วันนี้" : ""}`} actions={<><ButtonLink href={`/attendance/export?month=${date.slice(0, 7)}`} variant="secondary" external download><Download size={16} />ส่งออกรายเดือน (Excel)</ButtonLink><ButtonLink href={`/attendance/print?month=${date.slice(0, 7)}`} variant="secondary" external><Download size={16} />PDF</ButtonLink><DateNav date={date} keep={{ q, branch, status, range: range === 7 ? undefined : String(range) }} /></>} />
      <StatGrid>
        <StatCard icon={Users} label="ต้องทำงานวันนี้" value={working} hint={`ไม่นับวันหยุด ${summary.dayOff} · ลา ${summary.leave}`} />
        <StatCard icon={UserCheck} tone="success" label="ลงเวลาแล้ว" value={`${checkedIn}/${working}`} hint={working ? `${Math.round((checkedIn / working) * 100)}% ของพนักงานที่ต้องทำงาน` : "ไม่มีผู้ที่ต้องทำงาน"} />
        <StatCard icon={Clock} tone="warning" label="มาสาย" value={summary.late} hint={`ตรงเวลา ${summary.onTime} คน`} />
        <StatCard icon={UserX} tone="danger" label="ไม่พบการลงเวลา" value={summary.missing} hint={date === today ? "อาจยังไม่ถึงเวลาเข้างาน" : "ขาดงานหรือไม่ได้ลงเวลา"} />
      </StatGrid>

      <AttendanceTrend days={trend} active={date} today={today} range={range} hrefForDay={(d) => link({ date: d === today ? undefined : d })} hrefForRange={(r) => link({ range: r === 7 ? undefined : String(r) })} />

      <div style={{ height: 24 }} />
      <Tabs
        label="สถานะการลงเวลา"
        active={status ?? "all"}
        items={[
          { key: "all", label: "ทั้งหมด", count: inBranch.length, href: link({ status: undefined }) },
          ...STATUSES.map((st) => ({ key: st, label: STATUS_LABEL[st], count: countOf(st), href: link({ status: st }) })),
        ]}
      />
      <AttendanceFilters branches={att.branches.sort((a, b) => a._id.localeCompare(b._id)).map((b) => ({ id: b._id, name: b.name }))} values={{ q, branch, status, date: date === today ? undefined : date, range: range === 7 ? undefined : String(range) }} resultCount={rows.length} />
      <AttendanceTable rows={rows} isToday={date === today} />
    </>
  );
}

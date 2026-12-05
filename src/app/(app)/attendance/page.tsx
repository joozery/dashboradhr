import { AttendanceTable } from "@/components/attendance/AttendanceTable";
import { DateNav } from "@/components/attendance/DateNav";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { bangkokDate, isDate, thaiDate } from "@/lib/format";
import { getAttendance } from "@/lib/queries";
import s from "./attendance.module.css";

export default async function AttendancePage({ searchParams }: PageProps<"/attendance">) {
  await requireUser();
  const { date: raw } = await searchParams;
  const date = isDate(raw) ? raw : bangkokDate();
  const { items, summary } = await getAttendance(date);

  return (
    <>
      <PageHeader title="การลงเวลา" description={thaiDate(date)} actions={<DateNav date={date} />} />
      <div className={s.chips}>
        <Badge tone="success">ตรงเวลา {summary.onTime}</Badge>
        <Badge tone="warning">สาย {summary.late}</Badge>
        <Badge tone="danger">ไม่พบการลงเวลา {summary.missing}</Badge>
        <Badge tone="info">ลา {summary.leave}</Badge>
        <Badge tone="neutral">วันหยุด {summary.dayOff}</Badge>
      </div>
      <AttendanceTable rows={items} />
    </>
  );
}

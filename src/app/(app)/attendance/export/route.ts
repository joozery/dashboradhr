import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { bangkokDate, isMonth } from "@/lib/format";
import { getMonthlyAttendanceReport } from "@/lib/queries";
import { xlsxResponse } from "@/lib/xlsx";

/** Monthly attendance summary per employee (?month=YYYY-MM). */
export async function GET(request: Request) {
  await requireUser();
  const month = new URL(request.url).searchParams.get("month") ?? bangkokDate().slice(0, 7);
  if (!isMonth(month)) return new Response("invalid month", { status: 400 });
  const rows = await getMonthlyAttendanceReport(month);
  await audit("report.export", "attendance", month);
  return xlsxResponse(`attendance-${month}.xlsx`, `ลงเวลา ${month}`, [
    { header: "รหัส", key: "code", width: 10 }, { header: "ชื่อ", key: "name", width: 26 }, { header: "สาขา", key: "branch", width: 16 },
    { header: "วันทำงาน", key: "worked" }, { header: "ตรงเวลา", key: "onTime" }, { header: "มาสาย (ครั้ง)", key: "late" }, { header: "สายรวม (นาที)", key: "lateMinutes" },
    { header: "ขาดงาน (วัน)", key: "absent" }, { header: "ลา (วัน)", key: "leave" }, { header: "ชั่วโมงทำงานรวม", key: "hours", money: true }, { header: "ชั่วโมงอยู่เกินเวลาออกกะ", key: "overtime", money: true },
  ], rows.map((r) => ({
    code: r.employee.code, name: `${r.employee.prefix}${r.employee.firstName} ${r.employee.lastName}`, branch: r.branch?.name ?? "",
    worked: r.worked, onTime: r.onTime, late: r.late, lateMinutes: r.lateMinutes, absent: r.absent, leave: r.leave, hours: Math.round((r.workedMinutes / 60) * 100) / 100, overtime: Math.round((r.overtimeMinutes / 60) * 100) / 100,
  })));
}

import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { bangkokDate, isMonth } from "@/lib/format";
import { canSeeSalary } from "@/lib/permissions";
import { buildSheet, isReportKey, REPORTS, type ReportKey } from "@/lib/report-sheets";
import { xlsxWorkbookResponse } from "@/lib/xlsx";

/** Monthly Excel report: ?month=YYYY-MM&type=all|attendance|daily|leave|requests|payroll. "all" = one workbook, one sheet each. */
export async function GET(request: Request) {
  const user = await requireUser();
  const sp = new URL(request.url).searchParams;
  const month = sp.get("month") ?? bangkokDate().slice(0, 7);
  if (!isMonth(month)) return new Response("invalid month", { status: 400 });
  const type = sp.get("type") ?? "all";
  if (type !== "all" && !isReportKey(type)) return new Response("invalid type", { status: 400 });
  const seesPay = await canSeeSalary(user.role);
  if (type === "payroll" && !seesPay) return new Response("ไม่มีสิทธิ์ดูข้อมูลเงินเดือน", { status: 403 });
  const keys = (type === "all" ? (Object.keys(REPORTS) as ReportKey[]) : [type]).filter((k) => k !== "payroll" || seesPay);
  const sheets = await Promise.all(keys.map((k) => buildSheet(k, month)));
  await audit("report.export", "monthly", `${month} · ${keys.join(",")}`);
  return xlsxWorkbookResponse(`${type === "all" ? "report" : type}-${month}.xlsx`, sheets);
}

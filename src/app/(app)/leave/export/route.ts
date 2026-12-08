import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { isLeaveType, LEAVE_STATUS_LABEL, LEAVE_TYPES, type LeaveStatus } from "@/lib/config";
import { getLeaves } from "@/lib/queries";
import { xlsxResponse } from "@/lib/xlsx";

const isStatus = (v: unknown): v is LeaveStatus => v === "pending" || v === "approved" || v === "rejected";

/** Excel export of the leave list with the same filters as the page (status, type, q). */
export async function GET(request: Request) {
  await requireUser();
  const sp = new URL(request.url).searchParams;
  const status = sp.get("status"), type = sp.get("type"), q = sp.get("q")?.trim() || undefined;
  const { rows } = await getLeaves({ status: isStatus(status) ? status : undefined, type: isLeaveType(type) ? type : undefined, q });
  await audit("report.export", "leave", `${rows.length} รายการ`);
  return xlsxResponse("leave.xlsx", "ใบลา", [
    { header: "รหัส", key: "code", width: 10 }, { header: "ชื่อ", key: "name", width: 26 }, { header: "ประเภท", key: "type", width: 14 },
    { header: "ตั้งแต่", key: "from", width: 12 }, { header: "ถึง", key: "to", width: 12 }, { header: "จำนวนวัน", key: "days", width: 10 },
    { header: "เหตุผล", key: "reason", width: 36 }, { header: "สถานะ", key: "status", width: 14 }, { header: "ยื่นเมื่อ", key: "created", width: 12 }, { header: "หมายเหตุผู้อนุมัติ", key: "note", width: 28 },
  ], rows.map(({ leave: l, employee: e }) => ({
    code: e?.code ?? "", name: e ? `${e.prefix}${e.firstName} ${e.lastName}` : "", type: LEAVE_TYPES[l.type], from: l.startDate, to: l.endDate, days: l.days,
    reason: l.reason, status: LEAVE_STATUS_LABEL[l.status], created: l.createdAt.slice(0, 10), note: l.decisionNote ?? "",
  })));
}

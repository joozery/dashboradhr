import "server-only";
import { collections, EMPLOYEE_SAFE } from "@/lib/db";
import { CERT_KINDS, LEAVE_STATUS_LABEL, LEAVE_TYPES, REQUEST_KINDS } from "@/lib/config";
import { bangkokTime } from "@/lib/format";
import { getMonthlyAttendanceReport, getPayroll } from "@/lib/queries";
import type { Sheet } from "@/lib/xlsx";

/** Everything that can go into the monthly Excel report. Payroll is only offered to people who may see pay figures. */
export const REPORTS = {
  attendance: { label: "สรุปการลงเวลา", description: "วันทำงาน มาสาย ขาด ลา และชั่วโมงทำงานรวมของพนักงานแต่ละคน" },
  daily: { label: "ลงเวลารายวัน", description: "เวลาเข้า-ออกของทุกวันในเดือน แยกเป็นรายแถว" },
  leave: { label: "ใบลา", description: "ใบลาที่คาบเกี่ยวกับเดือนนี้ ทุกสถานะ" },
  requests: { label: "คำขอ", description: "เบิกเงิน สลิปย้อนหลัง หนังสือรับรอง และขอแก้เวลา ที่ยื่นในเดือนนี้" },
  payroll: { label: "เงินเดือน", description: "รายได้ รายการหัก และยอดสุทธิของพนักงานแต่ละคน" },
} as const;
export type ReportKey = keyof typeof REPORTS;
export const isReportKey = (v: unknown): v is ReportKey => typeof v === "string" && v in REPORTS;

const fullName = (e?: { prefix: string; firstName: string; lastName: string }) => (e ? `${e.prefix}${e.firstName} ${e.lastName}` : "");
const lastDay = (ym: string) => `${ym}-${String(new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate()).padStart(2, "0")}`;

export async function buildSheet(key: ReportKey, ym: string): Promise<Sheet> {
  const first = `${ym}-01`, last = lastDay(ym);
  const { employees, punches, leaves, requests } = await collections();

  if (key === "attendance") {
    const rows = await getMonthlyAttendanceReport(ym);
    return {
      name: "สรุปการลงเวลา",
      columns: [
        { header: "รหัส", key: "code", width: 10 }, { header: "ชื่อ", key: "name", width: 26 }, { header: "สาขา", key: "branch", width: 16 },
        { header: "วันทำงาน", key: "worked" }, { header: "ตรงเวลา", key: "onTime" }, { header: "มาสาย (ครั้ง)", key: "late" }, { header: "สายรวม (นาที)", key: "lateMinutes" },
        { header: "ขาดงาน (วัน)", key: "absent" }, { header: "ลา (วัน)", key: "leave" }, { header: "ชั่วโมงทำงานรวม", key: "hours", money: true },
      ],
      rows: rows.map((r) => ({ code: r.employee.code, name: fullName(r.employee), branch: r.branch?.name ?? "", worked: r.worked, onTime: r.onTime, late: r.late, lateMinutes: r.lateMinutes, absent: r.absent, leave: r.leave, hours: Math.round((r.workedMinutes / 60) * 100) / 100 })),
    };
  }

  const emps = await employees.find({}, { projection: EMPLOYEE_SAFE }).toArray();
  const byId = new Map(emps.map((e) => [e._id, e]));

  if (key === "daily") {
    const rows = await punches.find({ date: { $gte: first, $lte: last } }).sort({ date: 1 }).toArray();
    const sorted = rows.sort((a, b) => a.date.localeCompare(b.date) || (byId.get(a.employee)?.code ?? "").localeCompare(byId.get(b.employee)?.code ?? ""));
    return {
      name: "ลงเวลารายวัน",
      columns: [{ header: "วันที่", key: "date", width: 12 }, { header: "รหัส", key: "code", width: 10 }, { header: "ชื่อ", key: "name", width: 26 }, { header: "เข้างาน", key: "in", width: 10 }, { header: "ออกงาน", key: "out", width: 10 }, { header: "ชั่วโมง", key: "hours", money: true }],
      rows: sorted.map((p) => ({
        date: p.date, code: byId.get(p.employee)?.code ?? "", name: fullName(byId.get(p.employee)), in: bangkokTime(p.checkIn), out: p.checkOut ? bangkokTime(p.checkOut) : "",
        hours: p.checkOut ? Math.round((Math.max(0, new Date(p.checkOut).getTime() - new Date(p.checkIn).getTime()) / 3600000) * 100) / 100 : "",
      })),
    };
  }

  if (key === "leave") {
    const rows = await leaves.find({ startDate: { $lte: last }, endDate: { $gte: first } }).sort({ startDate: 1 }).toArray();
    return {
      name: "ใบลา",
      columns: [
        { header: "รหัส", key: "code", width: 10 }, { header: "ชื่อ", key: "name", width: 26 }, { header: "ประเภท", key: "type", width: 14 }, { header: "ตั้งแต่", key: "from", width: 12 }, { header: "ถึง", key: "to", width: 12 },
        { header: "จำนวนวัน", key: "days", width: 10 }, { header: "เหตุผล", key: "reason", width: 36 }, { header: "สถานะ", key: "status", width: 14 }, { header: "หมายเหตุผู้อนุมัติ", key: "note", width: 28 },
      ],
      rows: rows.map((l) => ({ code: byId.get(l.employee)?.code ?? "", name: fullName(byId.get(l.employee)), type: LEAVE_TYPES[l.type], from: l.startDate, to: l.endDate, days: l.days, reason: l.reason, status: LEAVE_STATUS_LABEL[l.status], note: l.decisionNote ?? "" })),
    };
  }

  if (key === "requests") {
    const rows = await requests.find({ createdAt: { $gte: first, $lt: `${lastDay(ym)}T99` } }).sort({ createdAt: 1 }).toArray();
    return {
      name: "คำขอ",
      columns: [
        { header: "ยื่นเมื่อ", key: "created", width: 12 }, { header: "รหัส", key: "code", width: 10 }, { header: "ชื่อ", key: "name", width: 26 }, { header: "ประเภท", key: "kind", width: 22 },
        { header: "รายละเอียด", key: "detail", width: 34 }, { header: "จำนวนเงิน", key: "amount", money: true }, { header: "สถานะ", key: "status", width: 14 }, { header: "หมายเหตุผู้อนุมัติ", key: "note", width: 28 }, { header: "แนบสลิปโอน", key: "proof", width: 12 },
      ],
      rows: rows.map((r) => ({
        created: r.createdAt.slice(0, 10), code: byId.get(r.employee)?.code ?? "", name: fullName(byId.get(r.employee)), kind: REQUEST_KINDS[r.kind],
        detail: r.kind === "slip" ? `สลิปเดือน ${r.month ?? ""}` : r.kind === "certificate" ? `${r.certKind ? CERT_KINDS[r.certKind] : ""} ${r.purpose ?? ""}`.trim() : r.kind === "punch" ? `${r.fixDate ?? ""} ${r.fixIn ?? ""}${r.fixOut ? `-${r.fixOut}` : ""} ${r.note ?? ""}`.trim() : r.note ?? "",
        amount: r.kind === "advance" ? r.amount ?? 0 : "", status: LEAVE_STATUS_LABEL[r.status], note: r.decisionNote ?? "", proof: r.kind === "advance" && r.status === "approved" ? (r.proof ? "แนบแล้ว" : "ยังไม่แนบ") : "",
      })),
    };
  }

  const { rows } = await getPayroll(ym);
  const amt = (lines: { label: string; amount: number }[], prefix: string) => lines.find((l) => l.label.startsWith(prefix))?.amount ?? 0;
  return {
    name: "เงินเดือน",
    columns: [
      { header: "รหัส", key: "code", width: 10 }, { header: "ชื่อ", key: "name", width: 26 }, { header: "สาขา", key: "branch", width: 16 },
      { header: "เงินเดือน", key: "salary", money: true }, { header: "ค่าตำแหน่ง", key: "allowance", money: true }, { header: "ค่าคอมมิชชั่น", key: "commission", money: true }, { header: "เบี้ยขยัน", key: "diligence", money: true }, { header: "โบนัส", key: "bonus", money: true }, { header: "รายได้อื่นๆ", key: "otherEarnings", money: true },
      { header: "ภาษีหัก ณ ที่จ่าย", key: "tax", money: true }, { header: "ประกันสังคม", key: "sso", money: true }, { header: "เบิกล่วงหน้า", key: "advances", money: true }, { header: "หักขาดงาน", key: "absent", money: true }, { header: "หักอื่นๆ", key: "otherDeductions", money: true }, { header: "สุทธิ", key: "net", money: true },
    ],
    rows: rows.map(({ code, name, branch, slip: s }) => ({
      code, name, branch, salary: amt(s.earnings, "เงินเดือน"), allowance: amt(s.earnings, "ค่าตำแหน่ง"), commission: amt(s.earnings, "ค่าคอม"), diligence: amt(s.earnings, "เบี้ยขยัน"), bonus: amt(s.earnings, "โบนัส"), otherEarnings: amt(s.earnings, "รายได้อื่น"),
      tax: amt(s.deductions, "ภาษี"), sso: amt(s.deductions, "ประกันสังคม"), advances: amt(s.deductions, "หักเบิก"), absent: amt(s.deductions, "หักขาดงาน"), otherDeductions: amt(s.deductions, "หักอื่น"), net: s.net,
    })),
  };
}

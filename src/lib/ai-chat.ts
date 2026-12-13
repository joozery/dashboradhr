import "server-only";
import { collections, EMPLOYEE_SAFE } from "./db";
import { addDays, bangkokDate, DAY_NAMES } from "./format";
import { getMonthlyAttendanceReport, getPayroll } from "./queries";

export const CHAT_SYSTEM = "คุณเป็นผู้ช่วยฝ่ายบุคคลของร้านยางรถยนต์ ตอบเป็นภาษาไทย กระชับ ชัดเจน ใช้ข้อมูลที่ให้มาเท่านั้น ห้ามเดาหรือแต่งตัวเลข ถ้าข้อมูลไม่พอให้บอกตรงๆ ว่าไม่มีข้อมูลนั้น ในข้อมูล พนักงานแต่ละคนอ้างด้วยรหัส (เช่น EMP001) ให้อ้างถึงด้วยรหัสเดิมเท่านั้น ห้ามเดาชื่อจริง ถ้าถามจัดอันดับให้แสดงเป็นรายการเรียงลำดับพร้อมตัวเลข ตอบเป็นข้อเสนอแนะประกอบการตัดสินใจ ไม่ใช่ข้อสรุปขั้นสุดท้าย";

const prevMonth = (m: string) => addDays(`${m}-01`, -1).slice(0, 7);

/**
 * A compact, current snapshot of the company for the model: one line per active employee, identified by employee code only
 * (names, ID numbers, bank accounts and phone numbers never leave the server). Pay appears only for roles allowed to see it.
 */
export async function chatContext(canSeePay: boolean) {
  const today = bangkokDate();
  const month = today.slice(0, 7);
  const year = today.slice(0, 4);
  const { employees, branches, leaves, requests, tasks, employeeRecords } = await collections();
  const [staff, branchList, attNow, attPrev, yearLeaves, pendingLeaves, pendingReq, monthTasks, recs, payroll] = await Promise.all([
    employees.find({ active: true }, { projection: EMPLOYEE_SAFE }).sort({ code: 1 }).toArray(),
    branches.find().toArray(),
    getMonthlyAttendanceReport(month),
    getMonthlyAttendanceReport(prevMonth(month)),
    leaves.find({ status: "approved", startDate: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } }, { projection: { employee: 1, type: 1, days: 1 } }).toArray(),
    leaves.countDocuments({ status: "pending" }),
    requests.countDocuments({ status: "pending" }),
    tasks.find({ dueDate: { $gte: `${month}-01`, $lte: `${month}-31` } }, { projection: { employee: 1, status: 1, dueDate: 1 } }).toArray(),
    employeeRecords.find({ kind: { $in: ["appraisal", "warning"] } }).sort({ date: -1 }).limit(300).toArray(),
    canSeePay ? getPayroll(month) : Promise.resolve(undefined),
  ]);
  const branchName = new Map(branchList.map((b) => [b._id, b.name]));
  const att = (rows: typeof attNow) => new Map(rows.map((r) => [r.employee._id, r]));
  const now = att(attNow), prev = att(attPrev);
  const pay = new Map((payroll?.rows ?? []).map((r) => [r.employeeId, r]));
  const att1 = (r?: (typeof attNow)[number]) => (r ? `ทำงาน ${r.worked} วัน ตรงเวลา ${r.onTime} สาย ${r.late} ครั้ง/${r.lateMinutes} นาที ขาด ${r.absent} ลา ${r.leave}` : "ไม่มีข้อมูล");

  const lines = staff.map((e) => {
    const used = (type: string) => yearLeaves.filter((l) => l.employee === e._id && l.type === type).reduce((s, l) => s + l.days, 0);
    const t = monthTasks.filter((x) => x.employee === e._id);
    const r = recs.filter((x) => x.employee === e._id).slice(0, 2).map((x) => `${x.date} ${x.kind === "appraisal" ? `ประเมิน ${x.score}/5` : "ใบเตือน"}`).join(", ");
    const p = pay.get(e._id);
    return [
      `${e.code} | ${e.position} | สาขา${branchName.get(e.branchId) ?? "-"} | เริ่ม ${e.startDate} | หยุดวัน${DAY_NAMES[e.dayOff]}`,
      `เดือนนี้: ${att1(now.get(e._id))}`,
      `เดือนก่อน: ${att1(prev.get(e._id))}`,
      `ลาปีนี้(อนุมัติ): ป่วย ${used("sick")} กิจ ${used("personal")} อื่นๆ ${used("other")} วัน`,
      `งานเดือนนี้: ${t.length} งาน เสร็จ ${t.filter((x) => x.status === "done").length} เกินกำหนด ${t.filter((x) => x.status !== "done" && x.dueDate < today).length}`,
      r ? `ประวัติ: ${r}` : "",
      canSeePay ? `เงินเดือน ${Math.round(e.salary)} บาท${p ? ` · สุทธิเดือนนี้ ${Math.round(p.slip.net)}` : ""}` : "",
    ].filter(Boolean).join(" ; ");
  });
  const codeName = new Map(staff.map((e) => [e.code, `${e.prefix}${e.firstName} ${e.lastName}`]));
  const text = [
    `วันนี้ ${today} (เดือน ${month}) พนักงานที่ทำงานอยู่ ${staff.length} คน`,
    `ใบลารออนุมัติ ${pendingLeaves} รายการ, คำขออื่นรออนุมัติ ${pendingReq} รายการ`,
    "รายชื่อพนักงาน (หนึ่งบรรทัดต่อคน):",
    ...lines,
  ].join("\n");
  return { text, codeName };
}

/** code → full name for every employee (also ex-employees), used to show names in stored answers. */
export async function employeeNames() {
  const { employees } = await collections();
  const rows = await employees.find({}, { projection: { code: 1, prefix: 1, firstName: 1, lastName: 1 } }).toArray();
  return new Map(rows.map((e) => [e.code, `${e.prefix}${e.firstName} ${e.lastName}`]));
}

/** Puts real names next to employee codes in the model's answer (done after the call, so names never reach the provider). */
export function nameCodes(answer: string, codeName: Map<string, string>) {
  const codes = [...codeName.keys()].sort((a, b) => b.length - a.length);
  if (codes.length === 0) return answer;
  const re = new RegExp(`\\b(${codes.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "g");
  return answer.replace(re, (c) => `${codeName.get(c)} (${c})`);
}

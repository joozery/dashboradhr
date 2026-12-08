import "server-only";
import { collections, EMPLOYEE_SAFE } from "./db";
import { addDays, bangkokDate } from "./format";
import { getMonthlyAttendanceReport, getPayroll } from "./queries";

const SYSTEM = "คุณเป็นผู้ช่วยฝ่ายบุคคลของร้านยางรถยนต์ ตอบเป็นภาษาไทย กระชับ เป็นข้อๆ อิงเฉพาะตัวเลขที่ให้มา ห้ามเดาข้อมูลที่ไม่มี และบอกชัดเจนว่านี่เป็นข้อเสนอแนะประกอบการตัดสินใจของผู้บริหาร ไม่ใช่ข้อสรุปขั้นสุดท้าย";
export { SYSTEM as AI_SYSTEM };

/** Facts about one employee for one month, using the employee code instead of any name (nothing identifying leaves the server). */
export async function perfFacts(employeeId: string, month: string) {
  const { employees, tasks, dailyReports, employeeRecords, requests } = await collections();
  const e = await employees.findOne({ _id: employeeId }, { projection: EMPLOYEE_SAFE });
  if (!e) return undefined;
  const att = (await getMonthlyAttendanceReport(month)).find((r) => r.employee._id === employeeId);
  const first = `${month}-01`, last = `${month}-31`, today = bangkokDate();
  const [t, reports, recs, ot] = await Promise.all([
    tasks.find({ employee: employeeId, dueDate: { $gte: first, $lte: last } }).toArray(),
    dailyReports.countDocuments({ employee: employeeId, date: { $gte: first, $lte: last } }),
    employeeRecords.find({ employee: employeeId, kind: { $in: ["appraisal", "warning"] } }).sort({ date: -1 }).limit(5).toArray(),
    requests.find({ employee: employeeId, kind: "ot", status: "approved", otDate: { $gte: first, $lte: last } }, { projection: { otHours: 1 } }).toArray(),
  ]);
  const done = t.filter((x) => x.status === "done").length;
  const overdue = t.filter((x) => x.status !== "done" && x.dueDate < today).length;
  return {
    code: e.code,
    text: [
      `พนักงานรหัส ${e.code} ตำแหน่ง ${e.position} เริ่มงาน ${e.startDate} · เดือน ${month}`,
      att ? `การลงเวลา: ทำงาน ${att.worked} วัน (ตรงเวลา ${att.onTime}, สาย ${att.late} ครั้ง รวม ${att.lateMinutes} นาที), ขาด ${att.absent} วัน, ลา ${att.leave} วัน, ชั่วโมงทำงานรวม ${(att.workedMinutes / 60).toFixed(1)}, อยู่เกินเวลาออกกะ ${(att.overtimeMinutes / 60).toFixed(1)} ชม.` : "การลงเวลา: ไม่มีข้อมูล",
      `งานที่ได้รับมอบหมายที่กำหนดส่งในเดือนนี้: ${t.length} งาน เสร็จ ${done}, เกินกำหนดยังไม่เสร็จ ${overdue}`,
      `รายงานประจำวันที่ส่ง: ${reports} ฉบับ`,
      `OT ที่อนุมัติ: ${ot.reduce((s, r) => s + (r.otHours ?? 0), 0)} ชม.`,
      recs.length ? `ประวัติล่าสุด: ${recs.map((r) => `${r.date} ${r.kind === "appraisal" ? `ประเมิน ${r.score}/5` : "ใบเตือน"} - ${r.text}`).join(" | ")}` : "ประวัติประเมิน/ใบเตือน: ไม่มี",
    ].join("\n"),
  };
}

export async function perfPrompt(employeeId: string, month: string) {
  const f = await perfFacts(employeeId, month);
  if (!f) return undefined;
  return `${f.text}\n\nวิเคราะห์ผลงานของพนักงานคนนี้ในเดือนนี้: 1) จุดเด่น 2) จุดที่ควรปรับปรุง 3) ข้อเสนอแนะการพัฒนา 4) ข้อมูลประกอบการพิจารณาโบนัส (ให้ความเห็นระดับ สูง/กลาง/ต่ำ พร้อมเหตุผลจากตัวเลข) ตอบไม่เกิน 250 คำ`;
}

const prevMonth = (m: string) => addDays(`${m}-01`, -1).slice(0, 7);

/** Payroll month vs. the previous one. Deterministic anomaly checks are computed here; the AI only narrates them. */
export async function payrollPrompt(month: string) {
  const [cur, prev] = await Promise.all([getPayroll(month), getPayroll(prevMonth(month))]);
  if (cur.rows.length === 0) return undefined;
  const prevNet = new Map(prev.rows.map((r) => [r.code, r.slip.net]));
  const sum = (rows: typeof cur.rows, f: (r: (typeof cur.rows)[number]) => number) => Math.round(rows.reduce((s, r) => s + f(r), 0));
  const anomalies: string[] = [];
  for (const r of cur.rows) {
    const before = prevNet.get(r.code);
    if (before && before > 0 && Math.abs(r.slip.net - before) / before > 0.2) anomalies.push(`${r.code}: สุทธิ ${Math.round(before)} → ${Math.round(r.slip.net)} (${(((r.slip.net - before) / before) * 100).toFixed(0)}%)`);
    if (r.absentDays >= 3) anomalies.push(`${r.code}: ขาดงาน ${r.absentDays} วัน`);
    if (r.otHours >= 40) anomalies.push(`${r.code}: OT ${r.otHours} ชม.`);
    if (r.slip.net <= 0) anomalies.push(`${r.code}: ยอดสุทธิไม่เป็นบวก (${Math.round(r.slip.net)})`);
  }
  const lines = [
    `งวดเงินเดือน ${month} (${cur.closed ? "ปิดงวดแล้ว" : "ยังไม่ปิดงวด"}) พนักงาน ${cur.rows.length} คน`,
    `รวมรายได้ ${sum(cur.rows, (r) => r.slip.totalEarnings)} บาท, รวมรายการหัก ${sum(cur.rows, (r) => r.slip.totalDeductions)} บาท, จ่ายสุทธิรวม ${sum(cur.rows, (r) => r.slip.net)} บาท`,
    prev.rows.length ? `เดือนก่อน (${prevMonth(month)}): พนักงาน ${prev.rows.length} คน จ่ายสุทธิรวม ${sum(prev.rows, (r) => r.slip.net)} บาท` : "ไม่มีข้อมูลเดือนก่อนให้เปรียบเทียบ",
    `OT รวม ${sum(cur.rows, (r) => r.otHours)} ชม., ประกันสังคมรวม ${sum(cur.rows, (r) => r.slip.sso)} บาท, เบิกล่วงหน้าหักรวม ${sum(cur.rows, (r) => r.slip.deductions.find((d) => d.label.startsWith("หักเบิก"))?.amount ?? 0)} บาท`,
    `ตารางรายคน (รหัส | เงินเดือน | สุทธิ | OT ชม. | ขาด วัน):`,
    ...cur.rows.map((r) => `${r.code} | ${Math.round(r.slip.earnings[0].amount)} | ${Math.round(r.slip.net)} | ${r.otHours} | ${r.absentDays}`),
    `ความผิดปกติที่ระบบตรวจพบ: ${anomalies.length ? anomalies.join("; ") : "ไม่พบ"}`,
  ];
  return `${lines.join("\n")}\n\nสรุปสำหรับผู้บริหาร: 1) ภาพรวมต้นทุนเงินเดือนและการเปลี่ยนแปลงจากเดือนก่อน 2) ความผิดปกติที่ควรตรวจก่อนปิดงวด (อธิบายเหตุผลที่เป็นไปได้ แต่ระบุว่าเป็นข้อสันนิษฐาน) 3) ข้อเสนอแนะ ตอบไม่เกิน 300 คำ`;
}

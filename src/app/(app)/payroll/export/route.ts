import { requireUser } from "@/lib/auth";
import { bangkokDate, isMonth } from "@/lib/format";
import { getPayroll } from "@/lib/queries";
import { xlsxResponse } from "@/lib/xlsx";
import { audit } from "@/lib/audit";

// Spreadsheet apps run cells starting with = + - @ as formulas; neutralise them.
const cell = (v: string | number) => {
  const s = String(v);
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET(request: Request) {
  await requireUser();
  const month = new URL(request.url).searchParams.get("month") ?? bangkokDate().slice(0, 7);
  if (!isMonth(month)) return new Response("invalid month", { status: 400 });

  const { rows } = await getPayroll(month);
  // Lines are looked up by label: the OT line only exists when someone has overtime, so positions shift.
  const amt = (lines: { label: string; amount: number }[], prefix: string) => lines.find((l) => l.label.startsWith(prefix))?.amount ?? 0;
  if (new URL(request.url).searchParams.get("format") === "xlsx") {
    await audit("payroll.export", month, "xlsx");
    return xlsxResponse(`payroll-${month}.xlsx`, `เงินเดือน ${month}`, [
      { header: "รหัส", key: "code", width: 10 }, { header: "ชื่อ", key: "name", width: 26 }, { header: "สาขา", key: "branch", width: 16 },
      { header: "เงินเดือน", key: "salary", money: true }, { header: "ค่าตำแหน่ง", key: "allowance", money: true }, { header: "ค่าคอมมิชชั่น", key: "commission", money: true },
      { header: "ค่าล่วงเวลา (OT)", key: "ot", money: true }, { header: "เบี้ยขยัน", key: "diligence", money: true }, { header: "โบนัส", key: "bonus", money: true }, { header: "รายได้อื่นๆ", key: "otherEarnings", money: true }, { header: "ภาษีหัก ณ ที่จ่าย", key: "tax", money: true }, { header: "ประกันสังคม", key: "sso", money: true },
      { header: "เบิกล่วงหน้า", key: "advances", money: true }, { header: "หักขาดงาน", key: "absent", money: true }, { header: "หักอื่นๆ", key: "otherDeductions", money: true }, { header: "สุทธิ", key: "net", money: true },
    ], rows.map(({ code, name, branch, slip: s }) => ({
      code, name, branch, salary: amt(s.earnings, "เงินเดือน"), allowance: amt(s.earnings, "ค่าตำแหน่ง"), commission: amt(s.earnings, "ค่าคอม"), ot: amt(s.earnings, "ค่าล่วงเวลา"),
      diligence: amt(s.earnings, "เบี้ยขยัน"), bonus: amt(s.earnings, "โบนัส"), tax: amt(s.deductions, "ภาษี"), otherEarnings: amt(s.earnings, "รายได้อื่น"), sso: amt(s.deductions, "ประกันสังคม"), advances: amt(s.deductions, "หักเบิก"), absent: amt(s.deductions, "หักขาดงาน"), otherDeductions: amt(s.deductions, "หักอื่น"), net: s.net,
    })));
  }
  const header = ["รหัส", "ชื่อ", "สาขา", "เงินเดือน", "ค่าตำแหน่ง", "ค่าคอมมิชชั่น", "ค่าล่วงเวลา (OT)", "เบี้ยขยัน", "โบนัส", "รายได้อื่นๆ", "ภาษีหัก ณ ที่จ่าย", "ประกันสังคม", "เบิกล่วงหน้า", "หักขาดงาน", "หักอื่นๆ", "สุทธิ"];
  const lines = rows.map(({ code, name, branch, slip: s }) => [code, name, branch, amt(s.earnings, "เงินเดือน"), amt(s.earnings, "ค่าตำแหน่ง"), amt(s.earnings, "ค่าคอม"), amt(s.earnings, "ค่าล่วงเวลา"), amt(s.earnings, "เบี้ยขยัน"), amt(s.earnings, "โบนัส"), amt(s.earnings, "รายได้อื่น"), amt(s.deductions, "ภาษี"), amt(s.deductions, "ประกันสังคม"), amt(s.deductions, "หักเบิก"), amt(s.deductions, "หักขาดงาน"), amt(s.deductions, "หักอื่น"), s.net].map(cell).join(","));
  const csv = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="payroll-${month}.csv"`, "Cache-Control": "no-store" } });
}

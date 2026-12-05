import { requireUser } from "@/lib/auth";
import { bangkokDate, isMonth } from "@/lib/format";
import { getPayroll } from "@/lib/queries";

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
  const header = ["รหัส", "ชื่อ", "สาขา", "เงินเดือน", "ค่าตำแหน่ง", "ค่าคอมมิชชั่น", "รายได้อื่นๆ", "ประกันสังคม", "เบิกล่วงหน้า", "หักขาดงาน", "หักอื่นๆ", "สุทธิ"];
  const lines = rows.map(({ code, name, branch, slip: s }) => [code, name, branch, s.earnings[0].amount, s.earnings[1].amount, s.earnings[2].amount, s.earnings[3].amount, s.deductions[0].amount, s.deductions[1].amount, s.deductions[2].amount, s.deductions[3].amount, s.net].map(cell).join(","));
  const csv = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="payroll-${month}.csv"`, "Cache-Control": "no-store" } });
}

"use server";

import { revalidatePath } from "next/cache";
import { MANAGERS } from "@/lib/config";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { collections } from "@/lib/db";
import { bangkokDate, isMonth } from "@/lib/format";
import { isDuplicateKey } from "@/lib/mongo-errors";
import { getPayroll } from "@/lib/queries";

export type AdjustState = { error: string; saved: number };

const money = (v: FormDataEntryValue | null) => {
  const n = Number(String(v ?? "").trim() || 0);
  return Number.isFinite(n) && n >= 0 && n <= 10_000_000 ? Math.round(n * 100) / 100 : NaN;
};

export async function saveAdjustment(prev: AdjustState, formData: FormData): Promise<AdjustState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): AdjustState => ({ error, saved: prev.saved });
  const month = String(formData.get("month") ?? "");
  const employee = String(formData.get("employee") ?? "");
  if (!isMonth(month)) return fail("เดือนไม่ถูกต้อง");

  const { employees, adjustments, runs } = await collections();
  if (await runs.findOne({ _id: month }, { projection: { _id: 1 } })) return fail("งวดนี้ปิดแล้ว แก้ไขไม่ได้");
  if (!(await employees.findOne({ _id: employee }, { projection: { _id: 1 } }))) return fail("ไม่พบพนักงาน");

  const commission = money(formData.get("commission"));
  const otherEarnings = money(formData.get("otherEarnings"));
  const otherDeductions = money(formData.get("otherDeductions"));
  const bonus = money(formData.get("bonus"));
  const diligence = money(formData.get("diligence"));
  const tax = money(formData.get("tax"));
  if ([commission, otherEarnings, otherDeductions, bonus, diligence, tax].some(Number.isNaN)) return fail("จำนวนเงินไม่ถูกต้อง");

  const absentRaw = String(formData.get("absentDays") ?? "").trim();
  let absentDays: number | undefined;
  if (absentRaw !== "") {
    absentDays = Number(absentRaw);
    if (!Number.isInteger(absentDays) || absentDays < 0 || absentDays > 31) return fail("จำนวนวันขาดต้องเป็นจำนวนเต็ม 0-31");
  }

  await adjustments.updateOne(
    { _id: `${month}|${employee}` },
    {
      $set: { month, employee, commission, otherEarnings, otherDeductions, bonus, diligence, tax, note: String(formData.get("note") ?? "").trim().slice(0, 300), updatedBy: user.id, updatedAt: new Date().toISOString(), ...(absentDays !== undefined ? { absentDays } : {}) },
      ...(absentDays === undefined ? { $unset: { absentDays: "" } } : {}),
    },
    { upsert: true },
  );
  await audit("payroll.adjust", `${month}|${employee}`);
  revalidatePath("/payroll");
  return { error: "", saved: Date.now() };
}

/** Freezes the month's payslips. Returns an error message, or "" on success. */
export async function closeMonth(month: string): Promise<string> {
  const user = await requireUser(MANAGERS);
  if (!isMonth(month)) return "เดือนไม่ถูกต้อง";
  if (month > bangkokDate().slice(0, 7)) return "ยังปิดงวดล่วงหน้าไม่ได้";
  const { runs } = await collections();
  const { rows, closed } = await getPayroll(month);
  if (closed) return "งวดนี้ปิดไปแล้ว";
  if (rows.length === 0) return "ไม่มีพนักงานในงวดนี้";
  try {
    await runs.insertOne({
      _id: month, closedAt: new Date().toISOString(), closedBy: user.id,
      payslips: rows.map((r) => ({ employee: r.employeeId, code: r.code, name: r.name, branch: r.branch, absentDays: r.absentDays, slip: r.slip })),
    });
  } catch (error) {
    if (isDuplicateKey(error)) return "งวดนี้ปิดไปแล้ว";
    throw error;
  }
  await audit("payroll.close", month);
  revalidatePath("/payroll");
  return "";
}

export async function reopenMonth(month: string): Promise<string> {
  await requireUser(MANAGERS);
  if (!isMonth(month)) return "เดือนไม่ถูกต้อง";
  const { runs } = await collections();
  await runs.deleteOne({ _id: month });
  await audit("payroll.reopen", month);
  revalidatePath("/payroll");
  return "";
}

"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { collections, type EmployeeDoc } from "@/lib/db";
import { isDate } from "@/lib/format";
import { isDuplicateKey } from "@/lib/mongo-errors";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function addEmployee(_prev: string, formData: FormData): Promise<string> {
  await requireUser(["hr"]);
  const { employees, branches } = await collections();

  const code = text(formData, "code").toUpperCase();
  const startDate = text(formData, "startDate");
  const salary = Number(text(formData, "salary"));
  const dayOff = Number(text(formData, "dayOff"));
  const branchId = text(formData, "branchId");
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) return "รหัสพนักงานไม่ถูกต้อง (ใช้ A-Z, 0-9 และ - เท่านั้น)";
  if (!text(formData, "firstName") || !text(formData, "lastName")) return "กรุณากรอกชื่อและนามสกุล";
  if (!isDate(startDate)) return "วันเริ่มงานไม่ถูกต้อง";
  if (!Number.isFinite(salary) || salary < 0) return "เงินเดือนไม่ถูกต้อง";
  if (!Number.isInteger(dayOff) || dayOff < 0 || dayOff > 6) return "วันหยุดไม่ถูกต้อง";
  if (!(await branches.findOne({ _id: branchId }))) return "ไม่พบสาขานี้";

  const doc: EmployeeDoc = {
    _id: `e${Date.now().toString(36)}`,
    code,
    prefix: text(formData, "prefix"),
    firstName: text(formData, "firstName"),
    lastName: text(formData, "lastName"),
    nickname: text(formData, "nickname"),
    position: text(formData, "position"),
    branchId,
    startDate,
    salary,
    positionAllowance: 0,
    phone: text(formData, "phone"),
    dayOff,
    active: true,
  };
  try {
    await employees.insertOne(doc);
  } catch (error) {
    if (isDuplicateKey(error)) return `รหัส ${code} ถูกใช้แล้ว`;
    throw error;
  }
  revalidatePath("/employees");
  return "";
}

export async function setActive(id: string, active: boolean) {
  await requireUser(["hr"]);
  const { employees } = await collections();
  await employees.updateOne({ _id: id }, { $set: { active } });
  revalidatePath("/employees");
}

"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { collections, type EmployeeDoc } from "@/lib/db";
import { isDate } from "@/lib/format";
import { isDuplicateKey } from "@/lib/mongo-errors";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export type AddEmployeeState = { error: string; saved: number };

export async function addEmployee(_prev: AddEmployeeState, formData: FormData): Promise<AddEmployeeState> {
  const fail = (error: string): AddEmployeeState => ({ error, saved: _prev.saved });
  await requireUser(["hr"]);
  const { employees, branches } = await collections();

  const code = text(formData, "code").toUpperCase();
  const startDate = text(formData, "startDate");
  const salary = Number(text(formData, "salary"));
  const dayOff = Number(text(formData, "dayOff"));
  const branchId = text(formData, "branchId");
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) return fail("รหัสพนักงานไม่ถูกต้อง (ใช้ A-Z, 0-9 และ - เท่านั้น)");
  if (!text(formData, "firstName") || !text(formData, "lastName")) return fail("กรุณากรอกชื่อและนามสกุล");
  if (!isDate(startDate)) return fail("วันเริ่มงานไม่ถูกต้อง");
  if (!Number.isFinite(salary) || salary < 0) return fail("เงินเดือนไม่ถูกต้อง");
  if (!Number.isInteger(dayOff) || dayOff < 0 || dayOff > 6) return fail("วันหยุดไม่ถูกต้อง");
  if (!(await branches.findOne({ _id: branchId }))) return fail("ไม่พบสาขานี้");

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
    if (isDuplicateKey(error)) return fail(`รหัส ${code} ถูกใช้แล้ว`);
    throw error;
  }
  revalidatePath("/employees");
  return { error: "", saved: Date.now() };
}

export async function setActive(id: string, active: boolean) {
  await requireUser(["hr"]);
  const { employees } = await collections();
  await employees.updateOne({ _id: id }, { $set: { active } });
  revalidatePath("/employees");
  revalidatePath(`/employees/${id}`);
}

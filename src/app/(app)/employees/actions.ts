"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { BANKS, MANAGERS } from "@/lib/config";
import { collections, type EmployeeDoc } from "@/lib/db";
import { isDate } from "@/lib/format";
import { isDuplicateKey } from "@/lib/mongo-errors";
import { hashPassword } from "@/lib/password";
import { isValidThaiId } from "@/lib/thai-id";

export type EmployeeFormState = { error: string; saved: number };

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const PASSWORD_RULE = "รหัสผ่านต้องยาว 8-100 ตัวอักษร";
const validPassword = (p: string) => p.length >= 8 && p.length <= 100;

/** Shared by create and update. Returns the fields to store, or an error message. */
async function parseEmployee(f: FormData): Promise<{ error: string } | { error?: undefined; fields: Omit<EmployeeDoc, "_id" | "code" | "active"> }> {
  const firstName = text(f, "firstName");
  const lastName = text(f, "lastName");
  const startDate = text(f, "startDate");
  const salary = Number(text(f, "salary"));
  const positionAllowance = Number(text(f, "positionAllowance") || 0);
  const dayOff = Number(text(f, "dayOff"));
  const branchId = text(f, "branchId");
  const idCard = text(f, "idCard").replace(/[\s-]/g, "");
  const bankName = text(f, "bankName");
  const bankAccount = text(f, "bankAccount").replace(/[\s-]/g, "");

  if (!["นาย", "นางสาว", "นาง"].includes(text(f, "prefix"))) return { error: "คำนำหน้าไม่ถูกต้อง" };
  if (!firstName || !lastName || firstName.length > 60 || lastName.length > 60) return { error: "กรุณากรอกชื่อและนามสกุล" };
  if (!text(f, "position")) return { error: "กรุณากรอกตำแหน่ง" };
  if (!isDate(startDate)) return { error: "วันเริ่มงานไม่ถูกต้อง" };
  if (!Number.isFinite(salary) || salary < 0 || salary > 10_000_000) return { error: "เงินเดือนไม่ถูกต้อง" };
  if (!Number.isFinite(positionAllowance) || positionAllowance < 0 || positionAllowance > 10_000_000) return { error: "ค่าตำแหน่งไม่ถูกต้อง" };
  if (!Number.isInteger(dayOff) || dayOff < 0 || dayOff > 6) return { error: "วันหยุดไม่ถูกต้อง" };
  if (idCard && !isValidThaiId(idCard)) return { error: "เลขบัตรประชาชนไม่ถูกต้อง (13 หลัก ตรวจเลขท้ายไม่ผ่าน)" };
  if (bankName && !(BANKS as readonly string[]).includes(bankName)) return { error: "ธนาคารไม่ถูกต้อง" };
  if (bankAccount && !/^\d{10,15}$/.test(bankAccount)) return { error: "เลขบัญชีต้องเป็นตัวเลข 10-15 หลัก" };
  if (bankAccount && !bankName) return { error: "กรุณาเลือกธนาคาร" };

  const { branches } = await collections();
  if (!(await branches.findOne({ _id: branchId }, { projection: { _id: 1 } }))) return { error: "ไม่พบสาขานี้" };

  return {
    fields: {
      prefix: text(f, "prefix"), firstName, lastName, nickname: text(f, "nickname").slice(0, 30), position: text(f, "position").slice(0, 60),
      branchId, startDate, salary, positionAllowance, phone: text(f, "phone").slice(0, 30), dayOff,
      ...(idCard ? { idCard } : {}), ...(bankName ? { bankName } : {}), ...(bankAccount ? { bankAccount } : {}),
    },
  };
}

/** New employee, with the login (username = employee code) they will use in the employee app. */
export async function createEmployee(prev: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  await requireUser(MANAGERS);
  const fail = (error: string): EmployeeFormState => ({ error, saved: prev.saved });

  const code = text(formData, "code").toUpperCase();
  const password = String(formData.get("password") ?? "");
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) return fail("รหัสพนักงานไม่ถูกต้อง (ใช้ A-Z, 0-9 และ - เท่านั้น)");
  if (!validPassword(password)) return fail(PASSWORD_RULE);
  const parsed = await parseEmployee(formData);
  if (parsed.error !== undefined) return fail(parsed.error);

  const { employees } = await collections();
  try {
    await employees.insertOne({
      _id: `e${Date.now().toString(36)}`, code, active: true, ...parsed.fields,
      passwordHash: hashPassword(password), mustChangePassword: true,
    });
  } catch (error) {
    if (isDuplicateKey(error)) return fail(`รหัส ${code} ถูกใช้แล้ว`);
    throw error;
  }
  revalidatePath("/", "layout");
  return { error: "", saved: Date.now() };
}

/** Edits personal / work / pay data. The code (login name) and password are not touched here. */
export async function updateEmployee(prev: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  await requireUser(MANAGERS);
  const fail = (error: string): EmployeeFormState => ({ error, saved: prev.saved });
  const id = text(formData, "id");
  const parsed = await parseEmployee(formData);
  if (parsed.error !== undefined) return fail(parsed.error);

  const { idCard, bankName, bankAccount, ...rest } = parsed.fields;
  const { employees } = await collections();
  const result = await employees.updateOne({ _id: id }, {
    $set: { ...rest, ...(idCard ? { idCard } : {}), ...(bankName ? { bankName } : {}), ...(bankAccount ? { bankAccount } : {}) },
    $unset: { ...(idCard ? {} : { idCard: "" }), ...(bankName ? {} : { bankName: "" }), ...(bankAccount ? {} : { bankAccount: "" }) },
  });
  if (result.matchedCount === 0) return fail("ไม่พบพนักงาน");
  revalidatePath("/", "layout");
  return { error: "", saved: Date.now() };
}

/** HR sets a new employee-app password; the employee must change it at next sign-in. Returns an error or "". */
export async function resetEmployeePassword(id: string, password: string): Promise<string> {
  await requireUser(MANAGERS);
  if (!validPassword(password)) return PASSWORD_RULE;
  const { employees } = await collections();
  const result = await employees.updateOne({ _id: id }, { $set: { passwordHash: hashPassword(password), mustChangePassword: true } });
  if (result.matchedCount === 0) return "ไม่พบพนักงาน";
  revalidatePath(`/employees/${id}`);
  return "";
}

export async function setActive(id: string, active: boolean) {
  await requireUser(MANAGERS);
  const { employees } = await collections();
  await employees.updateOne({ _id: id }, { $set: { active } });
  revalidatePath("/", "layout");
}

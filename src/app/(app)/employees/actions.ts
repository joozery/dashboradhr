"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { BANKS, EMPLOYEE_DOC_KINDS, isRecordKind, MANAGERS } from "@/lib/config";
import { randomBytes } from "node:crypto";
import { bangkokDate, isDate } from "@/lib/format";
import { collections, type EmployeeDoc } from "@/lib/db";
import { isDuplicateKey } from "@/lib/mongo-errors";
import { isTime } from "@/lib/work-settings";
import { hashPassword } from "@/lib/password";
import { canSeeSalary } from "@/lib/permissions";
import { deleteFile, uploadFile } from "@/lib/storage";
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
  const diligenceAllowance = Number(text(f, "diligenceAllowance") || 0);
  const dayOff = Number(text(f, "dayOff"));
  const branchId = text(f, "branchId");
  const idCard = text(f, "idCard").replace(/[\s-]/g, "");
  const bankName = text(f, "bankName");
  const bankAccount = text(f, "bankAccount").replace(/[\s-]/g, "");
  const scanId = text(f, "scanId");

  if (!["นาย", "นางสาว", "นาง"].includes(text(f, "prefix"))) return { error: "คำนำหน้าไม่ถูกต้อง" };
  if (!firstName || !lastName || firstName.length > 60 || lastName.length > 60) return { error: "กรุณากรอกชื่อและนามสกุล" };
  if (!text(f, "position")) return { error: "กรุณากรอกตำแหน่ง" };
  if (!isDate(startDate)) return { error: "วันเริ่มงานไม่ถูกต้อง" };
  if (!Number.isFinite(salary) || salary < 0 || salary > 10_000_000) return { error: "เงินเดือนไม่ถูกต้อง" };
  if (!Number.isFinite(diligenceAllowance) || diligenceAllowance < 0 || diligenceAllowance > 10_000_000) return { error: "เบี้ยขยันไม่ถูกต้อง" };
  if (!Number.isInteger(dayOff) || dayOff < 0 || dayOff > 6) return { error: "วันหยุดไม่ถูกต้อง" };
  const shiftStart = text(f, "shiftStart");
  const shiftEnd = text(f, "shiftEnd");
  if ((shiftStart && !isTime(shiftStart)) || (shiftEnd && !isTime(shiftEnd))) return { error: "เวลากะไม่ถูกต้อง" };
  if ((shiftStart && !shiftEnd) || (!shiftStart && shiftEnd)) return { error: "กรุณาระบุเวลาเข้าและออกของกะให้ครบ (หรือเว้นว่างทั้งคู่)" };
  if (shiftStart && shiftEnd <= shiftStart) return { error: "เวลาออกกะต้องหลังเวลาเข้ากะ" };
  if (idCard && !isValidThaiId(idCard)) return { error: "เลขบัตรประชาชนไม่ถูกต้อง (13 หลัก ตรวจเลขท้ายไม่ผ่าน)" };
  if (bankName && !(BANKS as readonly string[]).includes(bankName)) return { error: "ธนาคารไม่ถูกต้อง" };
  if (bankAccount && !/^\d{10,15}$/.test(bankAccount)) return { error: "เลขบัญชีต้องเป็นตัวเลข 10-15 หลัก" };
  if (bankAccount && !bankName) return { error: "กรุณาเลือกธนาคาร" };

  if (scanId && !/^\d{1,9}$/.test(scanId)) return { error: "รหัสในเครื่องสแกนต้องเป็นตัวเลข 1-9 หลัก" };
  if (scanId) {
    // Every scanner counts its own User IDs from 1, so the same ID may repeat across branches but not within one.
    const clash = await (await collections()).employees.findOne({ scanId, branchId, _id: { $ne: text(f, "id") } }, { projection: { firstName: 1 } });
    if (clash) return { error: `รหัสในเครื่องสแกน ${scanId} ถูกใช้โดย ${clash.firstName} ในสาขานี้แล้ว (ต่างสาขาใช้เลขซ้ำได้)` };
  }
  const { branches } = await collections();
  if (!(await branches.findOne({ _id: branchId }, { projection: { _id: 1 } }))) return { error: "ไม่พบสาขานี้" };

  return {
    fields: {
      prefix: text(f, "prefix"), firstName, lastName, nickname: text(f, "nickname").slice(0, 30), position: text(f, "position").slice(0, 60),
      branchId, startDate, salary, diligenceAllowance, phone: text(f, "phone").slice(0, 30), dayOff,
      ...(idCard ? { idCard } : {}), ...(bankName ? { bankName } : {}), ...(bankAccount ? { bankAccount } : {}), ...(scanId ? { scanId } : {}),
      ...(shiftStart ? { shiftStart, shiftEnd } : {}), department: text(f, "department").slice(0, 60), emergencyName: text(f, "emergencyName").slice(0, 80), emergencyPhone: text(f, "emergencyPhone").slice(0, 30), emergencyRelation: text(f, "emergencyRelation").slice(0, 40),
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
  await audit("employee.create", code);
  revalidatePath("/", "layout");
  return { error: "", saved: Date.now() };
}

/** Edits personal / work / pay data. The code (login name) and password are not touched here. */
export async function updateEmployee(prev: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): EmployeeFormState => ({ error, saved: prev.saved });
  const id = text(formData, "id");
  const parsed = await parseEmployee(formData);
  if (parsed.error !== undefined) return fail(parsed.error);

  const { idCard, bankName, bankAccount, scanId, shiftStart, shiftEnd, ...rest } = parsed.fields;
  const { employees } = await collections();
  const before = await employees.findOne({ _id: id }, { projection: { salary: 1, diligenceAllowance: 1, position: 1 } });
  // Pay is untouched when the form has no pay fields, or when HR is not allowed to see/change it.
  if (before && (!formData.has("salary") || !(await canSeeSalary(user.role)))) { rest.salary = before.salary; rest.diligenceAllowance = before.diligenceAllowance ?? 0; }
  const result = await employees.updateOne({ _id: id }, {
    $set: { ...rest, ...(shiftStart ? { shiftStart, shiftEnd } : {}), ...(idCard ? { idCard } : {}), ...(bankName ? { bankName } : {}), ...(bankAccount ? { bankAccount } : {}), ...(scanId ? { scanId } : {}) },
    $unset: { ...(shiftStart ? {} : { shiftStart: "", shiftEnd: "" }), ...(idCard ? {} : { idCard: "" }), ...(bankName ? {} : { bankName: "" }), ...(bankAccount ? {} : { bankAccount: "" }), ...(scanId ? {} : { scanId: "" }) },
  });
  if (result.matchedCount === 0) return fail("ไม่พบพนักงาน");
  if (before && (before.salary !== rest.salary || (before.diligenceAllowance ?? 0) !== (rest.diligenceAllowance ?? 0) || before.position !== rest.position)) {
    const { employeeRecords } = await collections();
    const parts = [
      before.salary !== rest.salary ? `เงินเดือน ${before.salary.toLocaleString("th-TH")} → ${rest.salary.toLocaleString("th-TH")}` : "",
      (before.diligenceAllowance ?? 0) !== (rest.diligenceAllowance ?? 0) ? `เบี้ยขยัน ${(before.diligenceAllowance ?? 0).toLocaleString("th-TH")} → ${(rest.diligenceAllowance ?? 0).toLocaleString("th-TH")}` : "",
      before.position !== rest.position ? `ตำแหน่ง ${before.position} → ${rest.position}` : "",
    ].filter(Boolean);
    await employeeRecords.insertOne({ _id: `r${Date.now().toString(36)}${randomBytes(3).toString("hex")}`, employee: id, kind: "salary", date: bangkokDate(), text: parts.join(" · "), by: user.id, createdAt: new Date().toISOString() });
  }
  await audit("employee.update", id);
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
  await audit("employee.password", id);
  revalidatePath(`/employees/${id}`);
  return "";
}

export async function setActive(id: string, active: boolean) {
  const user = await requireUser(MANAGERS);
  const { employees, employeeRecords } = await collections();
  await employees.updateOne({ _id: id }, { $set: { active } });
  await employeeRecords.insertOne({ _id: `r${Date.now().toString(36)}${randomBytes(3).toString("hex")}`, employee: id, kind: "status", date: bangkokDate(), text: active ? "กลับมาทำงาน" : "ลาออก / พ้นสภาพ", by: user.id, createdAt: new Date().toISOString() });
  await audit("employee.active", id, active ? "กลับมาทำงาน" : "ลาออก");
  revalidatePath("/", "layout");
}

const fileOf = (f: FormData) => { const v = f.get("file"); return v instanceof File && v.size > 0 ? v : undefined; };

/** HR attaches a document (contract, ID copy, certificate...) to an employee. JPG/PNG/WebP/PDF up to 4 MB. */
export async function uploadEmployeeDocument(prev: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): EmployeeFormState => ({ error, saved: prev.saved });
  const id = text(formData, "id");
  const kind = text(formData, "kind");
  const title = text(formData, "title").slice(0, 80);
  const file = fileOf(formData);
  if (!(kind in EMPLOYEE_DOC_KINDS)) return fail("ประเภทเอกสารไม่ถูกต้อง");
  if (!file) return fail("กรุณาเลือกไฟล์");
  const { employees } = await collections();
  if (!(await employees.findOne({ _id: id }, { projection: { _id: 1 } }))) return fail("ไม่พบพนักงาน");
  let stored;
  try { stored = await uploadFile(`employees/${id}/docs`, file); } catch (error) { return fail(error instanceof Error ? error.message : "อัปโหลดไม่สำเร็จ"); }
  const doc = { id: randomBytes(6).toString("hex"), kind: kind as keyof typeof EMPLOYEE_DOC_KINDS, title: title || EMPLOYEE_DOC_KINDS[kind as keyof typeof EMPLOYEE_DOC_KINDS], file: stored, uploadedAt: new Date().toISOString(), uploadedBy: user.id };
  await employees.updateOne({ _id: id }, { $push: { documents: doc } });
  await audit("employee.document", id, `เพิ่ม ${doc.title} (${stored.name})`);
  revalidatePath(`/employees/${id}`);
  return { error: "", saved: Date.now() };
}

/** Returns an error message, or "" on success. */
export async function deleteEmployeeDocument(id: string, docId: string): Promise<string> {
  await requireUser(MANAGERS);
  const { employees } = await collections();
  const e = await employees.findOne({ _id: id }, { projection: { documents: 1 } });
  const doc = e?.documents?.find((d) => d.id === docId);
  if (!doc) return "ไม่พบเอกสาร";
  await employees.updateOne({ _id: id }, { $pull: { documents: { id: docId } } });
  await deleteFile(doc.file.key).catch((error) => console.error("delete file failed", error)); // the record is gone either way
  await audit("employee.document", id, `ลบ ${doc.title} (${doc.file.name})`);
  revalidatePath(`/employees/${id}`);
  return "";
}

/** Profile photo: images only. */
export async function uploadEmployeePhoto(prev: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  await requireUser(MANAGERS);
  const fail = (error: string): EmployeeFormState => ({ error, saved: prev.saved });
  const id = text(formData, "id");
  const file = fileOf(formData);
  if (!file) return fail("กรุณาเลือกรูป");
  if (!file.type.startsWith("image/")) return fail("รูปพนักงานต้องเป็นไฟล์ภาพ (JPG, PNG, WebP)");
  const { employees } = await collections();
  const e = await employees.findOne({ _id: id }, { projection: { photo: 1 } });
  if (!e) return fail("ไม่พบพนักงาน");
  let stored;
  try { stored = await uploadFile(`employees/${id}/photo`, file); } catch (error) { return fail(error instanceof Error ? error.message : "อัปโหลดไม่สำเร็จ"); }
  await employees.updateOne({ _id: id }, { $set: { photo: stored } });
  if (e.photo) await deleteFile(e.photo.key).catch((error) => console.error("delete old photo failed", error));
  await audit("employee.photo", id);
  revalidatePath("/", "layout");
  return { error: "", saved: Date.now() };
}

/** HR adds a history entry (appraisal, warning, note) to an employee. */
export async function addEmployeeRecord(prev: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): EmployeeFormState => ({ error, saved: prev.saved });
  const id = text(formData, "id");
  const kind = text(formData, "kind");
  const date = text(formData, "date");
  const body = text(formData, "text").slice(0, 1000);
  const score = Number(text(formData, "score") || 0);
  if (!isRecordKind(kind) || kind === "salary" || kind === "status") return fail("ประเภทไม่ถูกต้อง");
  if (!isDate(date)) return fail("กรุณาเลือกวันที่");
  if (body.length < 2) return fail("กรุณาระบุรายละเอียด");
  if (kind === "appraisal" && !(Number.isInteger(score) && score >= 1 && score <= 5)) return fail("คะแนนประเมินต้องเป็น 1-5");
  const { employees, employeeRecords } = await collections();
  if (!(await employees.findOne({ _id: id }, { projection: { _id: 1 } }))) return fail("ไม่พบพนักงาน");
  await employeeRecords.insertOne({ _id: `r${Date.now().toString(36)}${randomBytes(3).toString("hex")}`, employee: id, kind, date, text: body, ...(kind === "appraisal" ? { score } : {}), by: user.id, createdAt: new Date().toISOString() });
  await audit("employee.record", id, kind);
  revalidatePath(`/employees/${id}`);
  return { error: "", saved: Date.now() };
}

/** PDPA erasure for a former employee: wipes personal data and files but keeps the id, code and payroll history (legal retention). Executives only. */
export async function anonymizeEmployee(id: string, confirmCode: string): Promise<string> {
  const user = await requireUser(["executive"]);
  const { employees } = await collections();
  const e = await employees.findOne({ _id: id });
  if (!e) return "ไม่พบพนักงาน";
  if (e.active) return "ต้องตั้งพนักงานเป็นลาออกก่อน";
  if (confirmCode.trim().toUpperCase() !== e.code) return "รหัสพนักงานที่พิมพ์ยืนยันไม่ตรง";
  for (const f of [e.photo, ...(e.documents ?? []).map((d) => d.file)]) if (f) await deleteFile(f.key).catch(() => undefined);
  await employees.updateOne({ _id: id }, {
    $set: { prefix: "", firstName: "ผู้ใช้ที่ถูกลบ", lastName: e.code, nickname: "", phone: "" },
    $unset: { idCard: "", bankName: "", bankAccount: "", passwordHash: "", photo: "", documents: "", emergencyName: "", emergencyPhone: "", emergencyRelation: "", pdpaConsent: "" },
  });
  const { employeeRecords } = await collections();
  await employeeRecords.deleteMany({ employee: id, kind: { $in: ["warning", "appraisal", "note"] } });
  await audit("pdpa.anonymize", e.code, `โดย ${user.id}`);
  revalidatePath("/", "layout");
  return "";
}

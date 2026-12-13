"use server";

import { revalidatePath } from "next/cache";
import { ACTIVE_LEAVE_TYPES, MANAGERS } from "@/lib/config";
import { audit } from "@/lib/audit";
import { requireUser, startSession } from "@/lib/auth";
import type { Role } from "@/lib/config";
import { collections } from "@/lib/db";
import { isDate } from "@/lib/format";
import { isTime } from "@/lib/work-settings";
import { isDuplicateKey } from "@/lib/mongo-errors";
import { hashPassword, verifyPassword } from "@/lib/password";

export type FormState = { error: string; saved: number };
const failWith = (prev: FormState) => (error: string): FormState => ({ error, saved: prev.saved });
const ok = (): FormState => ({ error: "", saved: Date.now() });
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const isRole = (v: string): v is Role => v === "hr" || v === "executive";
const PASSWORD_RULE = "รหัสผ่านต้องยาว 8-100 ตัวอักษร";
const validPassword = (p: string) => p.length >= 8 && p.length <= 100;

/** Any signed-in user. Re-issues the cookie because changing the password ends all other sessions. */
export async function changeOwnPassword(prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const fail = failWith(prev);
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next !== String(formData.get("confirm") ?? "")) return fail("รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน");
  if (!validPassword(next)) return fail(PASSWORD_RULE);
  if (next === current) return fail("รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม");

  const { users } = await collections();
  const doc = await users.findOne({ _id: user.id });
  if (!doc || !verifyPassword(current, doc.passwordHash)) return fail("รหัสผ่านปัจจุบันไม่ถูกต้อง");
  const passwordHash = hashPassword(next);
  await users.updateOne({ _id: user.id }, { $set: { passwordHash } });
  await startSession(user.id, passwordHash);
  await audit("password.change", user.id);
  return ok();
}

export async function createUser(prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser(MANAGERS);
  const fail = failWith(prev);
  const username = text(formData, "username").toLowerCase();
  const name = text(formData, "name");
  const role = text(formData, "role");
  const password = String(formData.get("password") ?? "");
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return fail("ชื่อผู้ใช้ใช้ได้เฉพาะ a-z, 0-9, . _ - ยาว 3-30 ตัว");
  if (!name || name.length > 60) return fail("กรุณาระบุชื่อที่แสดง (ไม่เกิน 60 ตัวอักษร)");
  if (!isRole(role)) return fail("บทบาทไม่ถูกต้อง");
  if (!validPassword(password)) return fail(PASSWORD_RULE);
  const { users } = await collections();
  try {
    await users.insertOne({ _id: username, name, role, passwordHash: hashPassword(password) });
  } catch (error) {
    if (isDuplicateKey(error)) return fail(`ชื่อผู้ใช้ ${username} มีอยู่แล้ว`);
    throw error;
  }
  await audit("user.create", username, `${role}`);
  revalidatePath("/settings");
  return ok();
}

/** Edit name / role, and optionally set a new password (which signs that user out everywhere). */
export async function updateUser(prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireUser(MANAGERS);
  const fail = failWith(prev);
  const id = text(formData, "id");
  const name = text(formData, "name");
  const role = text(formData, "role");
  const password = String(formData.get("password") ?? "");
  if (!name || name.length > 60) return fail("กรุณาระบุชื่อที่แสดง (ไม่เกิน 60 ตัวอักษร)");
  if (!isRole(role)) return fail("บทบาทไม่ถูกต้อง");
  if (password && !validPassword(password)) return fail(PASSWORD_RULE);

  const { users } = await collections();
  const target = await users.findOne({ _id: id });
  if (!target) return fail("ไม่พบผู้ใช้");
  if (target._id === me.id && role !== target.role) return fail("เปลี่ยนบทบาทของตัวเองไม่ได้");

  const passwordHash = password ? hashPassword(password) : undefined;
  await users.updateOne({ _id: id }, { $set: { name, role, ...(passwordHash ? { passwordHash } : {}) } });
  if (passwordHash && id === me.id) await startSession(id, passwordHash);
  await audit("user.update", id, `${role}${password ? " + ตั้งรหัสผ่านใหม่" : ""}`);
  revalidatePath("/settings");
  return ok();
}

/** Returns an error message, or "" on success. */
export async function deleteUser(id: string): Promise<string> {
  const me = await requireUser(MANAGERS);
  if (id === me.id) return "ลบบัญชีของตัวเองไม่ได้";
  const { users } = await collections();
  const target = await users.findOne({ _id: id });
  if (!target) return "ไม่พบผู้ใช้";
  await users.deleteOne({ _id: id });
  await audit("user.delete", id);
  revalidatePath("/settings");
  return "";
}

const percent = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 20 ? Math.round(n * 100) / 10000 : NaN; // 2.5 → 0.025
};

export async function saveBranch(prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser(MANAGERS);
  const fail = failWith(prev);
  const id = text(formData, "id");
  const name = text(formData, "name");
  const commissionRate = percent(text(formData, "commissionPercent"));
  if (!name || name.length > 60) return fail("กรุณาระบุชื่อสาขา (ไม่เกิน 60 ตัวอักษร)");
  if (Number.isNaN(commissionRate)) return fail("อัตราค่าคอมมิชชันต้องอยู่ระหว่าง 0-20%");

  const { branches } = await collections();
  if (id) {
    const result = await branches.updateOne({ _id: id }, { $set: { name, commissionRate } });
    if (result.matchedCount === 0) return fail("ไม่พบสาขา");
  } else {
    const all = await branches.find({}, { projection: { _id: 1 } }).toArray();
    const next = Math.max(0, ...all.map((b) => Number(b._id.replace(/^b/, "")) || 0)) + 1;
    await branches.insertOne({ _id: `b${next}`, name, commissionRate });
  }
  await audit("branch.save", id || name, `${name} · ค่าคอม ${commissionRate * 100}%`);
  revalidatePath("/", "layout"); // branch names appear on most pages
  return ok();
}

const validDate = (d: string) => isDate(d) && !Number.isNaN(Date.parse(`${d}T12:00:00+07:00`));

/** Add a company holiday, or (with `id` = the original date) rename / move it. */
export async function saveHoliday(prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser(MANAGERS);
  const fail = failWith(prev);
  const id = text(formData, "id");
  const date = text(formData, "date");
  const name = text(formData, "name");
  if (!validDate(date)) return fail("กรุณาเลือกวันที่");
  if (!name || name.length > 80) return fail("กรุณาระบุชื่อวันหยุด (ไม่เกิน 80 ตัวอักษร)");

  const { holidays } = await collections();
  if (id && id === date) {
    await holidays.updateOne({ _id: id }, { $set: { name } });
  } else {
    try {
      await holidays.insertOne({ _id: date, name });
    } catch (error) {
      if (isDuplicateKey(error)) return fail("วันที่นี้ถูกตั้งเป็นวันหยุดแล้ว");
      throw error;
    }
    if (id) await holidays.deleteOne({ _id: id }); // date was changed
  }
  await audit("holiday.save", date, name);
  revalidatePath("/holidays");
  return ok();
}

/** Returns an error message, or "" on success. */
export async function deleteHoliday(date: string): Promise<string> {
  await requireUser(MANAGERS);
  if (!validDate(date)) return "วันที่ไม่ถูกต้อง";
  const { holidays } = await collections();
  await holidays.deleteOne({ _id: date });
  await audit("holiday.delete", date);
  revalidatePath("/holidays");
  return "";
}

/** Yearly leave days per type (0 = unlimited). */
export async function saveLeaveQuota(prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser(MANAGERS);
  const fail = failWith(prev);
  const values: Record<string, number> = {};
  for (const [key, label] of Object.entries(ACTIVE_LEAVE_TYPES)) {
    const n = Number(text(formData, key));
    if (!Number.isInteger(n) || n < 0 || n > 365) return fail(`สิทธิ์${label}ต้องเป็นจำนวนเต็ม 0-365 วัน (0 = ไม่จำกัด)`);
    values[key] = n;
  }
  const { settings } = await collections();
  await settings.updateOne({ _id: "leaveQuota" }, { $set: values }, { upsert: true });
  await audit("settings.leaveQuota", undefined, JSON.stringify(values));
  revalidatePath("/", "layout");
  return ok();
}

/** Shift hours (late = after the start), advance limit and alert thresholds. */
export async function saveWorkSettings(prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser(MANAGERS);
  const fail = failWith(prev);
  const shiftStart = text(formData, "shiftStart");
  const shiftEnd = text(formData, "shiftEnd");
  if (!isTime(shiftStart) || !isTime(shiftEnd)) return fail("กรุณาระบุเวลาเข้า-ออกงานให้ถูกต้อง");
  if (shiftEnd <= shiftStart) return fail("เวลาออกงานต้องหลังเวลาเข้างาน");
  const advanceLimitPct = Number(text(formData, "advanceLimitPct"));
  if (!Number.isFinite(advanceLimitPct) || advanceLimitPct < 0 || advanceLimitPct > 100) return fail("วงเงินเบิกล่วงหน้าต้องอยู่ระหว่าง 0-100% ของเงินเดือน");
  const alertNums = (["lateAlert", "absentAlert", "staleDays"] as const).map((k) => Number(text(formData, k)));
  if (alertNums.some((n, i) => !Number.isInteger(n) || n < 0 || n > (i === 2 ? 60 : 31))) return fail("เกณฑ์แจ้งเตือนต้องเป็นจำนวนเต็ม (0 = ปิดการแจ้งเตือน)");
  const [lateAlert, absentAlert, staleDays] = alertNums;
  const latePenalty = Number(text(formData, "latePenalty") || 0);
  if (!Number.isFinite(latePenalty) || latePenalty < 0 || latePenalty > 100000) return fail("ค่าปรับมาสายต้องเป็นตัวเลข 0-100,000 บาท (0 = ไม่ปรับ)");
  const lateGraceMinutes = Number(text(formData, "lateGraceMinutes") || 0), lateFreeCount = Number(text(formData, "lateFreeCount") || 0);
  if (!Number.isInteger(lateGraceMinutes) || lateGraceMinutes < 0 || lateGraceMinutes > 120) return fail("นาทีผ่อนผันต้องเป็นจำนวนเต็ม 0-120");
  if (!Number.isInteger(lateFreeCount) || lateFreeCount < 0 || lateFreeCount > 31) return fail("จำนวนครั้งที่ไม่ปรับต้องเป็นจำนวนเต็ม 0-31");
  const { settings } = await collections();
  await settings.updateOne({ _id: "work" }, { $set: { shiftStart, shiftEnd, advanceLimitPct, lateAlert, absentAlert, staleDays, latePenalty, lateGraceMinutes, lateFreeCount } }, { upsert: true });
  await audit("settings.work", undefined, `${shiftStart}-${shiftEnd} · ค่าปรับสาย ${latePenalty}`);
  revalidatePath("/", "layout");
  return ok();
}

/** Executive only: whether HR may see employees' pay figures. */
export async function saveSalaryVisibility(prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser(["executive"]);
  const hrSeesSalary = formData.get("hrSeesSalary") === "on";
  const { settings } = await collections();
  await settings.updateOne({ _id: "permissions" }, { $set: { hrSeesSalary } }, { upsert: true });
  await audit("settings.permissions", undefined, hrSeesSalary ? "HR เห็นเงินเดือน" : "ซ่อนเงินเดือนจาก HR");
  revalidatePath("/", "layout");
  return ok();
}

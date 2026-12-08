"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { audit } from "@/lib/audit";
import { uploadFile } from "@/lib/storage";
import { sendPush } from "@/lib/push";
import { requireUser } from "@/lib/auth";
import { isLeaveType, LEAVE_TYPES, MANAGERS } from "@/lib/config";
import { collections, EMPLOYEE_SAFE, type LeaveDoc } from "@/lib/db";
import { isDate } from "@/lib/format";
import { getHolidaySet } from "@/lib/holidays";
import { countLeaveDays } from "@/lib/leave";
import { getLeaveQuota } from "@/lib/leave-quota";
import { getLeaveUsage } from "@/lib/queries";

function refresh() {
  revalidatePath("/", "layout"); // sidebar badge, overview and attendance all depend on leaves
}

/** Returns an error message, or "" on success. Only HR may decide, and only pending requests. */
export async function decideLeave(id: string, decision: "approved" | "rejected", note: string): Promise<string> {
  const user = await requireUser(MANAGERS);
  if (decision !== "approved" && decision !== "rejected") return "คำสั่งไม่ถูกต้อง";
  const { leaves } = await collections();
  const target = await leaves.findOne({ _id: id }, { projection: { employee: 1 } });
  if (decision === "approved") {
    const leave = await leaves.findOne({ _id: id, status: "pending" });
    if (!leave) return "ใบลานี้ถูกดำเนินการไปแล้วหรือไม่พบข้อมูล";
    const quota = (await getLeaveQuota())[leave.type];
    if (quota > 0) {
      const used = (await getLeaveUsage(leave.employee, { year: leave.startDate.slice(0, 4) }))[leave.type]; // approved only; this one is still pending
      if (used + leave.days > quota) return `อนุมัติไม่ได้: เกินสิทธิ์${LEAVE_TYPES[leave.type]} (ใช้ไป ${used} + ขอ ${leave.days} จากสิทธิ์ ${quota} วัน) ปรับสิทธิ์ในตั้งค่าหรือไม่อนุมัติใบนี้`;
    }
  }
  const result = await leaves.updateOne(
    { _id: id, status: "pending" },
    { $set: { status: decision, decidedBy: user.id, decidedAt: new Date().toISOString(), decisionNote: note.trim().slice(0, 300) } },
  );
  if (result.matchedCount === 0) return "ใบลานี้ถูกดำเนินการไปแล้วหรือไม่พบข้อมูล";
  if (target) void sendPush([target.employee], decision === "approved" ? "ใบลาได้รับอนุมัติ" : "ใบลาไม่ได้รับอนุมัติ", note.trim().slice(0, 100) || "ดูรายละเอียดในแอป");
  await audit("leave.decide", id, `${decision}${note.trim() ? " · " + note.trim().slice(0, 100) : ""}`);
  refresh();
  return "";
}

export type CreateLeaveState = { error: string; saved: number };

/** HR records a leave on an employee's behalf (employees can also file their own from the app). */
export async function createLeave(prev: CreateLeaveState, formData: FormData): Promise<CreateLeaveState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): CreateLeaveState => ({ error, saved: prev.saved });
  const text = (k: string) => String(formData.get(k) ?? "").trim();

  const employeeId = text("employee");
  const type = text("type");
  const startDate = text("startDate");
  const endDate = text("endDate");
  const reason = text("reason").slice(0, 300);
  const approveNow = formData.get("approveNow") === "on";

  if (!isLeaveType(type)) return fail("ประเภทการลาไม่ถูกต้อง");
  if (!isDate(startDate) || !isDate(endDate)) return fail("กรุณาเลือกวันที่ให้ครบ");
  if (endDate < startDate) return fail("วันสิ้นสุดต้องไม่ก่อนวันเริ่ม");

  const { employees, leaves } = await collections();
  const employee = await employees.findOne({ _id: employeeId, active: true }, { projection: EMPLOYEE_SAFE });
  if (!employee) return fail("ไม่พบพนักงานคนนี้");

  const days = countLeaveDays(startDate, endDate, employee.dayOff, await getHolidaySet(startDate, endDate));
  if (days === 0) return fail("ช่วงวันที่เลือกเป็นวันหยุดประจำสัปดาห์หรือวันหยุดบริษัททั้งหมด");

  const quota = (await getLeaveQuota())[type];
  if (quota > 0) {
    const used = (await getLeaveUsage(employeeId, { year: startDate.slice(0, 4), includePending: true }))[type];
    if (used + days > quota) return fail(`สิทธิ์${LEAVE_TYPES[type]}ปีนี้เหลือ ${Math.max(0, quota - used)} วัน แต่ขอลา ${days} วัน`);
  }

  const overlap = await leaves.findOne({ employee: employeeId, status: { $in: ["pending", "approved"] }, startDate: { $lte: endDate }, endDate: { $gte: startDate } });
  if (overlap) return fail(`ซ้อนกับใบลาที่มีอยู่แล้ว (${overlap.startDate} ถึง ${overlap.endDate})`);

  const now = new Date().toISOString();
  const doc: LeaveDoc = {
    _id: `l${Date.now().toString(36)}${randomBytes(3).toString("hex")}`,
    employee: employeeId,
    type,
    startDate,
    endDate,
    days,
    reason,
    status: approveNow ? "approved" : "pending",
    createdAt: now,
    ...(approveNow ? { decidedBy: user.id, decidedAt: now } : {}),
  };
  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    try { doc.attachment = await uploadFile(`leave/${employeeId}`, file); } catch (error) { return fail(error instanceof Error ? error.message : "อัปโหลดไฟล์ไม่สำเร็จ"); }
  }
  await leaves.insertOne(doc);
  await audit("leave.create", employeeId, `${type} ${startDate} ถึง ${endDate} (${days} วัน)${approveNow ? " อนุมัติทันที" : ""}`);
  refresh();
  return { error: "", saved: Date.now() };
}

"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { requireUser } from "@/lib/auth";
import { isLeaveType, MANAGERS } from "@/lib/config";
import { collections, EMPLOYEE_SAFE, type LeaveDoc } from "@/lib/db";
import { isDate } from "@/lib/format";
import { countLeaveDays } from "@/lib/leave";

function refresh() {
  revalidatePath("/", "layout"); // sidebar badge, overview and attendance all depend on leaves
}

/** Returns an error message, or "" on success. Only HR may decide, and only pending requests. */
export async function decideLeave(id: string, decision: "approved" | "rejected", note: string): Promise<string> {
  const user = await requireUser(MANAGERS);
  if (decision !== "approved" && decision !== "rejected") return "คำสั่งไม่ถูกต้อง";
  const { leaves } = await collections();
  const result = await leaves.updateOne(
    { _id: id, status: "pending" },
    { $set: { status: decision, decidedBy: user.id, decidedAt: new Date().toISOString(), decisionNote: note.trim().slice(0, 300) } },
  );
  if (result.matchedCount === 0) return "ใบลานี้ถูกดำเนินการไปแล้วหรือไม่พบข้อมูล";
  refresh();
  return "";
}

export type CreateLeaveState = { error: string; saved: number };

/** HR records a leave on an employee's behalf (the employee app doesn't submit leaves yet). */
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

  const days = countLeaveDays(startDate, endDate, employee.dayOff);
  if (days === 0) return fail("ช่วงวันที่เลือกเป็นวันหยุดประจำสัปดาห์ทั้งหมด");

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
  await leaves.insertOne(doc);
  refresh();
  return { error: "", saved: Date.now() };
}

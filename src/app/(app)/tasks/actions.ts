"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { sendPush } from "@/lib/push";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { isTaskPriority, MANAGERS } from "@/lib/config";
import { collections, EMPLOYEE_SAFE, type TaskDoc } from "@/lib/db";
import { bangkokDate, isDate } from "@/lib/format";

export type TaskFormState = { error: string; saved: number };

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function createTask(prev: TaskFormState, formData: FormData): Promise<TaskFormState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): TaskFormState => ({ error, saved: prev.saved });
  const title = text(formData, "title");
  const description = text(formData, "description").slice(0, 1000);
  const priority = text(formData, "priority");
  const dueDate = text(formData, "dueDate");
  if (!title || title.length > 120) return fail("กรุณาระบุชื่องาน (ไม่เกิน 120 ตัวอักษร)");
  if (!isTaskPriority(priority)) return fail("ระดับความสำคัญไม่ถูกต้อง");
  if (!isDate(dueDate)) return fail("กรุณาเลือกวันกำหนดส่ง");
  if (dueDate < bangkokDate()) return fail("วันกำหนดส่งต้องไม่ก่อนวันนี้");
  const ids = formData.getAll("employee").map(String).filter(Boolean);
  if (ids.length === 0) return fail("กรุณาเลือกพนักงานอย่างน้อย 1 คน");

  const { employees, tasks } = await collections();
  const staff = await employees.find({ _id: { $in: ids }, active: true }, { projection: { ...EMPLOYEE_SAFE, _id: 1 } }).toArray();
  if (staff.length !== new Set(ids).size) return fail("พบพนักงานที่ไม่ถูกต้อง");
  const now = new Date().toISOString();
  const docs: TaskDoc[] = staff.map((e) => ({ _id: `t${Date.now().toString(36)}${randomBytes(3).toString("hex")}`, title, description, employee: e._id, assignedBy: user.id, priority, dueDate, status: "todo", createdAt: now, updatedAt: now }));
  await tasks.insertMany(docs);
  await audit("task.create", title, `${docs.length} คน · ส่ง ${dueDate}`);
  void sendPush(docs.map((d) => d.employee), "มีงานใหม่", `${title} · ส่งภายใน ${dueDate}`);
  revalidatePath("/tasks");
  return { error: "", saved: Date.now() };
}

/** approved → done; rejected → back to the employee as "doing" with the note. Returns an error message or "". */
export async function reviewTask(id: string, decision: "approved" | "rejected", note: string): Promise<string> {
  await requireUser(MANAGERS);
  if (decision !== "approved" && decision !== "rejected") return "คำสั่งไม่ถูกต้อง";
  const now = new Date().toISOString();
  const { tasks } = await collections();
  const result = await tasks.updateOne(
    { _id: id, status: "submitted" },
    decision === "approved"
      ? { $set: { status: "done", completedAt: now, updatedAt: now, reviewNote: note.trim().slice(0, 300) } }
      : { $set: { status: "doing", updatedAt: now, reviewNote: note.trim().slice(0, 300) || "ส่งกลับให้แก้ไข" }, $unset: { submittedAt: "" } },
  );
  if (result.matchedCount === 0) return "งานนี้ถูกตรวจไปแล้วหรือไม่พบข้อมูล";
  await audit("task.review", id, `${decision}${note.trim() ? " · " + note.trim().slice(0, 100) : ""}`);
  revalidatePath("/", "layout");
  return "";
}

export async function deleteTask(id: string): Promise<string> {
  await requireUser(MANAGERS);
  const { tasks } = await collections();
  const task = await tasks.findOneAndDelete({ _id: id });
  if (!task) return "ไม่พบงาน";
  await audit("task.delete", id, task.title);
  revalidatePath("/", "layout");
  return "";
}

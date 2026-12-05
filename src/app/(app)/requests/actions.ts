"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { requireUser } from "@/lib/auth";
import { CERT_KINDS, isRequestKind, type CertKind, MANAGERS } from "@/lib/config";
import { collections, EMPLOYEE_SAFE, type RequestDoc } from "@/lib/db";
import { isMonth } from "@/lib/format";

const refresh = () => revalidatePath("/", "layout"); // sidebar badge + page

/** Returns an error message, or "" on success. Only HR may decide, and only pending requests. */
export async function decideRequest(id: string, decision: "approved" | "rejected", note: string): Promise<string> {
  const user = await requireUser(MANAGERS);
  if (decision !== "approved" && decision !== "rejected") return "คำสั่งไม่ถูกต้อง";
  const { requests } = await collections();
  const result = await requests.updateOne(
    { _id: id, status: "pending" },
    { $set: { status: decision, decidedBy: user.id, decidedAt: new Date().toISOString(), decisionNote: note.trim().slice(0, 300) } },
  );
  if (result.matchedCount === 0) return "คำขอนี้ถูกดำเนินการไปแล้วหรือไม่พบข้อมูล";
  refresh();
  return "";
}

export type CreateRequestState = { error: string; saved: number };

/** HR records a request on an employee's behalf (the employee app doesn't submit these yet). */
export async function createRequest(prev: CreateRequestState, formData: FormData): Promise<CreateRequestState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): CreateRequestState => ({ error, saved: prev.saved });
  const text = (k: string) => String(formData.get(k) ?? "").trim();

  const kind = text("kind");
  if (!isRequestKind(kind)) return fail("ประเภทคำขอไม่ถูกต้อง");
  const { employees, requests } = await collections();
  const employee = await employees.findOne({ _id: text("employee"), active: true }, { projection: EMPLOYEE_SAFE });
  if (!employee) return fail("ไม่พบพนักงานคนนี้");

  const now = new Date().toISOString();
  const approveNow = formData.get("approveNow") === "on";
  const doc: RequestDoc = {
    _id: `r${Date.now().toString(36)}${randomBytes(3).toString("hex")}`,
    employee: employee._id,
    kind,
    status: approveNow ? "approved" : "pending",
    createdAt: now,
    ...(approveNow ? { decidedBy: user.id, decidedAt: now } : {}),
  };

  if (kind === "advance") {
    const amount = Number(text("amount"));
    if (!Number.isFinite(amount) || amount <= 0) return fail("กรุณาระบุจำนวนเงินให้ถูกต้อง");
    if (amount > employee.salary + employee.positionAllowance) return fail("จำนวนเงินเกินรายได้ต่อเดือนของพนักงาน");
    doc.amount = Math.round(amount);
    doc.note = text("note").slice(0, 300);
  } else if (kind === "slip") {
    const month = text("month");
    if (!isMonth(month)) return fail("กรุณาเลือกเดือนของสลิป");
    doc.month = month;
  } else {
    const certKind = text("certKind");
    if (!(certKind in CERT_KINDS)) return fail("ประเภทหนังสือรับรองไม่ถูกต้อง");
    doc.certKind = certKind as CertKind;
    doc.purpose = text("purpose").slice(0, 300);
  }

  await requests.insertOne(doc);
  refresh();
  return { error: "", saved: Date.now() };
}

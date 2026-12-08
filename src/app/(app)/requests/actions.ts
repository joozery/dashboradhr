"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { CERT_KINDS, isRequestKind, REQUEST_KINDS, type CertKind, MANAGERS } from "@/lib/config";
import { collections, EMPLOYEE_SAFE, type RequestDoc } from "@/lib/db";
import { bangkokDate, isDate, isMonth } from "@/lib/format";
import { sendPush } from "@/lib/push";
import { deleteFile, uploadFile } from "@/lib/storage";
import { advanceHeadroom, getWorkSettings, isTime } from "@/lib/work-settings";

const refresh = () => revalidatePath("/", "layout"); // sidebar badge + page

/** Returns an error message, or "" on success. Only HR may decide, and only pending requests. */
export async function decideRequest(id: string, decision: "approved" | "rejected", note: string): Promise<string> {
  const user = await requireUser(MANAGERS);
  if (decision !== "approved" && decision !== "rejected") return "คำสั่งไม่ถูกต้อง";
  const { requests, punches } = await collections();
  const found = await requests.findOne({ _id: id, status: "pending" });
  if (!found) return "คำขอนี้ถูกดำเนินการไปแล้วหรือไม่พบข้อมูล";
  const result = await requests.updateOne(
    { _id: id, status: "pending" },
    { $set: { status: decision, decidedBy: user.id, decidedAt: new Date().toISOString(), decisionNote: note.trim().slice(0, 300) } },
  );
  if (result.matchedCount === 0) return "คำขอนี้ถูกดำเนินการไปแล้วหรือไม่พบข้อมูล";
  if (decision === "approved" && found.kind === "punch" && found.fixDate && found.fixIn) {
    // Applying the correction: set the day's check-in (and check-out) in Bangkok time.
    const at = (t: string) => new Date(`${found.fixDate}T${t}:00+07:00`).toISOString();
    await punches.updateOne({ employee: found.employee, date: found.fixDate }, { $set: { checkIn: at(found.fixIn), checkOut: found.fixOut ? at(found.fixOut) : null } }, { upsert: true });
  }
  void sendPush([found.employee], `${decision === "approved" ? "อนุมัติ" : "ไม่อนุมัติ"}: ${REQUEST_KINDS[found.kind]}`, note.trim().slice(0, 100) || "ดูรายละเอียดในแอป");
  await audit("request.decide", id, `${decision}${note.trim() ? " · " + note.trim().slice(0, 100) : ""}`);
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
    const room = await advanceHeadroom(employee, (await getWorkSettings()).advanceLimitPct, bangkokDate().slice(0, 7));
    if (amount > room) return fail(`เกินวงเงินเบิกล่วงหน้าของเดือนนี้ (เหลือ ${room.toLocaleString("th-TH")} บาท)`);
    doc.amount = Math.round(amount);
    doc.note = text("note").slice(0, 300);
  } else if (kind === "punch") {
    const fixDate = text("fixDate"), fixIn = text("fixIn"), fixOut = text("fixOut");
    if (!isDate(fixDate) || fixDate > bangkokDate()) return fail("กรุณาเลือกวันที่ที่ต้องการแก้ไข (ไม่เกินวันนี้)");
    if (!isTime(fixIn) || (fixOut && (!isTime(fixOut) || fixOut <= fixIn))) return fail("เวลาเข้า/ออกไม่ถูกต้อง (เวลาออกต้องหลังเวลาเข้า)");
    doc.fixDate = fixDate; doc.fixIn = fixIn; if (fixOut) doc.fixOut = fixOut;
    doc.note = text("note").slice(0, 300);
  } else if (kind === "ot") {
    const otDate = text("otDate");
    const otHours = Number(text("otHours"));
    if (!isDate(otDate)) return fail("กรุณาเลือกวันที่ทำ OT");
    if (!Number.isFinite(otHours) || otHours < 0.5 || otHours > 12 || (otHours * 2) % 1 !== 0) return fail("จำนวนชั่วโมง OT ต้องอยู่ระหว่าง 0.5-12 (ทีละ 0.5)");
    if (await requests.findOne({ employee: employee._id, kind: "ot", otDate, status: { $in: ["pending", "approved"] } })) return fail("พนักงานมีคำขอ OT ของวันนี้อยู่แล้ว");
    doc.otDate = otDate;
    doc.otHours = otHours;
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
  await audit("request.create", employee._id, `${kind}${approveNow ? " (อนุมัติทันที)" : ""}`);
  refresh();
  return { error: "", saved: Date.now() };
}

/** HR attaches the bank transfer slip to an approved cash advance; the employee can open it in the app. */
export async function attachTransferProof(prev: CreateRequestState, formData: FormData): Promise<CreateRequestState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): CreateRequestState => ({ error, saved: prev.saved });
  const id = String(formData.get("id") ?? "");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("กรุณาเลือกไฟล์");
  const { requests } = await collections();
  const req = await requests.findOne({ _id: id, kind: "advance", status: "approved" });
  if (!req) return fail("แนบหลักฐานได้เฉพาะคำขอเบิกที่อนุมัติแล้ว");
  let proof;
  try { proof = await uploadFile(`proof/${req.employee}`, file); } catch (error) { return fail(error instanceof Error ? error.message : "อัปโหลดไฟล์ไม่สำเร็จ"); }
  await requests.updateOne({ _id: id }, { $set: { proof } });
  if (req.proof) await deleteFile(req.proof.key).catch(() => undefined);
  await audit("request.proof", id, `${user.id} · ${proof.name}`);
  refresh();
  return { error: "", saved: Date.now() };
}

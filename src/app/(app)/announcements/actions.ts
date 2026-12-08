"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { sendPush } from "@/lib/push";

export type AnnounceState = { error: string; saved: number };

export async function createAnnouncement(prev: AnnounceState, formData: FormData): Promise<AnnounceState> {
  const user = await requireUser(MANAGERS);
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim().slice(0, 2000);
  if (!title || title.length > 100) return { error: "กรุณาระบุหัวข้อ (ไม่เกิน 100 ตัวอักษร)", saved: prev.saved };
  if (!body) return { error: "กรุณาระบุรายละเอียด", saved: prev.saved };
  const { announcements } = await collections();
  await announcements.insertOne({ _id: `a${Date.now().toString(36)}${randomBytes(3).toString("hex")}`, title, body, createdBy: user.id, createdAt: new Date().toISOString() });
  await audit("announcement.create", title);
  void sendPush("all", `ข่าวสาร: ${title}`, body.slice(0, 120));
  revalidatePath("/announcements");
  return { error: "", saved: Date.now() };
}

export async function deleteAnnouncement(id: string): Promise<string> {
  await requireUser(MANAGERS);
  const { announcements } = await collections();
  const doc = await announcements.findOneAndDelete({ _id: id });
  if (!doc) return "ไม่พบข่าวสาร";
  await audit("announcement.delete", doc.title);
  revalidatePath("/announcements");
  return "";
}

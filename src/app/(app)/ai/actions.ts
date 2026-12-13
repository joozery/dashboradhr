"use server";

import { revalidatePath } from "next/cache";
import { AiError, askAi } from "@/lib/ai";
import { AI_SYSTEM, payrollPrompt, perfPrompt } from "@/lib/ai-reports";
import { CHAT_SYSTEM, chatContext, employeeNames, nameCodes } from "@/lib/ai-chat";
import { deleteChat, listChats, loadChat, saveTurn } from "@/lib/ai-chats";
import { canSeeSalary } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { isMonth } from "@/lib/format";

/** Generates (or regenerates) a saved AI report. Returns an error message, or "" on success. */
export async function generateAiReport(kind: "perf" | "payroll", key: string, month: string): Promise<string> {
  const user = await requireUser(MANAGERS);
  if (!isMonth(month)) return "เดือนไม่ถูกต้อง";
  if (kind !== "perf" && kind !== "payroll") return "ประเภทรายงานไม่ถูกต้อง";
  const prompt = kind === "perf" ? await perfPrompt(key, month) : await payrollPrompt(month);
  if (!prompt) return kind === "perf" ? "ไม่พบพนักงาน" : "ไม่มีข้อมูลเงินเดือนในงวดนี้";
  try {
    const r = await askAi(AI_SYSTEM, prompt);
    const { aiReports } = await collections();
    const id = kind === "perf" ? `perf:${key}:${month}` : `payroll:${month}`;
    await aiReports.replaceOne({ _id: id }, { kind, text: r.text, provider: r.provider, model: r.model, createdAt: new Date().toISOString(), createdBy: user.id }, { upsert: true });
    await audit("ai.report", id, `${r.provider}/${r.model}`);
    revalidatePath("/", "layout");
    return "";
  } catch (e) {
    return e instanceof AiError ? e.message : "เรียกใช้ AI ไม่สำเร็จ ลองอีกครั้งภายหลัง";
  }
}

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** One question in a stored chat (chatId null = start a new one). Each call counts against the monthly AI limit. */
export async function askEmployeeData(chatId: string | null, question: string): Promise<{ chatId?: string; answer?: string; error?: string }> {
  const user = await requireUser(MANAGERS);
  const q = String(question ?? "").trim();
  if (!q) return { error: "กรุณาพิมพ์คำถาม" };
  if (q.length > 500) return { error: "คำถามยาวเกินไป (ไม่เกิน 500 ตัวอักษร)" };
  try {
    const prior = chatId ? await loadChat(user.id, chatId) : null;
    const turns = (prior?.messages ?? []).slice(-8);
    const ctx = await chatContext(await canSeeSalary(user.role));
    const convo = turns.map((t) => `${t.role === "user" ? "ผู้ใช้" : "ผู้ช่วย"}: ${t.content.slice(0, 1500)}`).join("\n");
    const prompt = `ข้อมูลบริษัทล่าสุด:\n${ctx.text}\n\n${convo ? `บทสนทนาก่อนหน้า:\n${convo}\n\n` : ""}คำถามล่าสุดของผู้ใช้: ${q}`;
    const r = await askAi(CHAT_SYSTEM, prompt);
    const id = await saveTurn(user.id, prior ? chatId : null, q, r.text);
    await audit("ai.chat", id, q.slice(0, 120));
    return { chatId: id, answer: nameCodes(r.text, ctx.codeName) };
  } catch (e) {
    return { error: e instanceof AiError ? e.message : "เรียกใช้ AI ไม่สำเร็จ ลองอีกครั้งภายหลัง" };
  }
}

export async function loadAiChat(id: string): Promise<ChatMessage[]> {
  const user = await requireUser(MANAGERS);
  const chat = await loadChat(user.id, id);
  if (!chat) return [];
  const names = await employeeNames();
  return chat.messages.map((m) => ({ role: m.role, content: m.role === "assistant" ? nameCodes(m.content, names) : m.content }));
}

export async function listAiChats() {
  const user = await requireUser(MANAGERS);
  return listChats(user.id);
}

export async function deleteAiChat(id: string): Promise<void> {
  const user = await requireUser(MANAGERS);
  await deleteChat(user.id, id);
}

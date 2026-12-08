"use server";

import { revalidatePath } from "next/cache";
import { AiError, askAi } from "@/lib/ai";
import { AI_SYSTEM, payrollPrompt, perfPrompt } from "@/lib/ai-reports";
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

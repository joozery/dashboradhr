import "server-only";
import { collections } from "./db";
import { AI_PROVIDERS, getActiveAi, type AiProvider } from "./integrations";

export class AiError extends Error {}

const usageId = () => `aiUsage:${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7)}`;

async function post(url: string, headers: Record<string, string>, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(60_000) });
  const text = await res.text();
  if (!res.ok) {
    let detail = text.slice(0, 200);
    try { const j = JSON.parse(text); detail = j.error?.message ?? j.error ?? detail; } catch { /* keep raw */ }
    throw new AiError(res.status === 401 || res.status === 403 ? "API key ไม่ถูกต้องหรือไม่มีสิทธิ์" : `ผู้ให้บริการ AI ตอบกลับผิดพลาด (${res.status}): ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
  }
  return JSON.parse(text);
}

/** One AI call with the configured provider. Counts against the monthly call limit set in settings (budget guard). */
export async function askAi(system: string, prompt: string, override?: { provider: AiProvider; apiKey: string; model: string }, countUsage = true): Promise<{ text: string; provider: AiProvider; model: string }> {
  const cfg = override ? { ...override, limit: 0 } : await getActiveAi();
  if (!cfg) throw new AiError("ยังไม่ได้ตั้งค่า API key ของ AI (ตั้งค่า › เชื่อมต่อ/API)");
  if (countUsage && !override) {
    const { settings } = await collections();
    const limit = cfg.limit;
    const used = ((await settings.findOne({ _id: usageId() })) as { calls?: number } | null)?.calls ?? 0;
    if (limit > 0 && used >= limit) throw new AiError(`ใช้ AI ครบโควตาเดือนนี้แล้ว (${limit} ครั้ง) ปรับเพิ่มได้ที่ ตั้งค่า › เชื่อมต่อ/API`);
    await settings.updateOne({ _id: usageId() }, { $inc: { calls: 1 } } as never, { upsert: true });
  }
  const { provider, apiKey, model } = cfg;
  let text: string | undefined;
  if (provider === "anthropic") {
    const j = await post("https://api.anthropic.com/v1/messages", { "x-api-key": apiKey, "anthropic-version": "2023-06-01" }, { model, max_tokens: 1500, system, messages: [{ role: "user", content: prompt }] });
    text = j.content?.find((c: { type: string }) => c.type === "text")?.text;
  } else if (provider === "openai") {
    const j = await post("https://api.openai.com/v1/chat/completions", { Authorization: `Bearer ${apiKey}` }, { model, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] });
    text = j.choices?.[0]?.message?.content;
  } else {
    const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { "x-goog-api-key": apiKey }, { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }] });
    text = j.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
  }
  if (!text?.trim()) throw new AiError(`${AI_PROVIDERS[provider].label} ไม่ได้ส่งข้อความกลับมา`);
  return { text: text.trim(), provider, model };
}

export async function aiUsageThisMonth() {
  const { settings } = await collections();
  return ((await settings.findOne({ _id: usageId() })) as { calls?: number } | null)?.calls ?? 0;
}

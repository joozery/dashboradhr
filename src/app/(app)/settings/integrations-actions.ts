"use server";

import { revalidatePath } from "next/cache";
import { randomBytes, createHash } from "node:crypto";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { AiError, askAi } from "@/lib/ai";
import { collections } from "@/lib/db";
import { AI_PROVIDERS, getIntegrations, isAiProvider, type IntegrationsDoc } from "@/lib/integrations";
import { encryptSecret, maskSecret } from "@/lib/secrets";

type R = { error: string; message?: string };
const ok = (message?: string): R => ({ error: "", message });
const err = (error: string): R => ({ error });

async function patch(update: Record<string, unknown>, unset?: Record<string, ""> ) {
  const { settings } = await collections();
  await settings.updateOne({ _id: "integrations" }, { $set: update, ...(unset ? { $unset: unset } : {}) }, { upsert: true });
  revalidatePath("/settings");
}

/** Executives only: API keys are company secrets. Stored encrypted; never returned to the browser. */
export async function saveAiProvider(provider: string, apiKey: string, model: string): Promise<R> {
  await requireUser(["executive"]);
  if (!isAiProvider(provider)) return err("ผู้ให้บริการไม่ถูกต้อง");
  const key = apiKey.trim();
  if (key.length < 20 || key.length > 400 || /\s/.test(key)) return err("API key ไม่ถูกต้อง");
  const m = (model.trim() || AI_PROVIDERS[provider].defaultModel).slice(0, 80);
  if (!/^[\w.:\-/]+$/.test(m)) return err("ชื่อโมเดลไม่ถูกต้อง");
  // Verify with one tiny call before saving, without counting against the budget.
  try { await askAi("ตอบสั้นๆ", "ตอบว่า OK", { provider, apiKey: key, model: m }, false); } catch (e) { return err(e instanceof AiError ? e.message : "เชื่อมต่อผู้ให้บริการไม่สำเร็จ"); }
  const doc = await getIntegrations();
  await patch({ [`ai.${provider}`]: { keyEnc: encryptSecret(key), mask: maskSecret(key), model: m, updatedAt: new Date().toISOString() }, ...(doc.activeAi ? {} : { activeAi: provider }) });
  await audit("integration.save", `ai:${provider}`, m);
  return ok(`บันทึกและทดสอบ ${AI_PROVIDERS[provider].label} สำเร็จ`);
}

export async function removeAiProvider(provider: string): Promise<R> {
  await requireUser(["executive"]);
  if (!isAiProvider(provider)) return err("ผู้ให้บริการไม่ถูกต้อง");
  await patch({}, { [`ai.${provider}`]: "" });
  const doc = await getIntegrations();
  if (doc.activeAi === provider) await patch({}, { activeAi: "" });
  await audit("integration.remove", `ai:${provider}`);
  return ok("ลบ API key แล้ว");
}

export async function setAiOptions(active: string, limit: number): Promise<R> {
  await requireUser(["executive"]);
  if (!isAiProvider(active)) return err("ผู้ให้บริการไม่ถูกต้อง");
  if (!Number.isInteger(limit) || limit < 0 || limit > 100000) return err("โควตาต้องเป็นจำนวนเต็ม 0-100000 (0 = ไม่จำกัด)");
  const doc = await getIntegrations();
  if (!doc.ai?.[active]) return err("ยังไม่ได้ตั้งค่า API key ของผู้ให้บริการนี้");
  await patch({ activeAi: active, aiMonthlyLimit: limit });
  await audit("integration.save", "ai:options", `${active} · ${limit} ครั้ง/เดือน`);
  return ok("บันทึกแล้ว");
}

/** Firebase Cloud Messaging (push): paste the service-account JSON from Firebase console > Project settings > Service accounts. */
export async function saveFcm(json: string): Promise<R> {
  await requireUser(["executive"]);
  let parsed: { project_id?: string; client_email?: string; private_key?: string };
  try { parsed = JSON.parse(json); } catch { return err("ไฟล์ JSON ไม่ถูกต้อง"); }
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key?.includes("PRIVATE KEY")) return err("ไม่ใช่ไฟล์ service account ของ Firebase");
  await patch({ fcm: { projectId: parsed.project_id, clientEmail: parsed.client_email, credEnc: encryptSecret(json), updatedAt: new Date().toISOString() } });
  await audit("integration.save", "fcm", parsed.project_id);
  return ok("บันทึกการเชื่อมต่อ Firebase แล้ว");
}

export async function removeFcm(): Promise<R> {
  await requireUser(["executive"]);
  await patch({}, { fcm: "" });
  await audit("integration.remove", "fcm");
  return ok("ลบแล้ว");
}

/** Registers a fingerprint/face scanner. The device secret is shown ONCE; only its hash is stored. */
export async function addScanner(name: string): Promise<R & { secret?: string; id?: string }> {
  await requireUser(["executive"]);
  const n = name.trim().slice(0, 60);
  if (!n) return err("กรุณาตั้งชื่อเครื่อง เช่น เครื่องสแกนสาขาลาดพร้าว");
  const doc = await getIntegrations();
  if ((doc.scanners?.length ?? 0) >= 20) return err("เพิ่มเครื่องได้สูงสุด 20 เครื่อง");
  const id = `sc${randomBytes(4).toString("hex")}`;
  const secret = randomBytes(24).toString("base64url");
  await patch({ scanners: [...(doc.scanners ?? []), { id, name: n, secretHash: createHash("sha256").update(secret).digest("hex"), createdAt: new Date().toISOString() }] });
  await audit("integration.save", `scanner:${id}`, n);
  return { error: "", secret, id, message: "สร้างเครื่องแล้ว คัดลอกรหัสเครื่องไว้ทันที จะแสดงอีกไม่ได้" };
}

/** Registers a ZKTeco device that pushes over ADMS. Trusted by serial number (shown on the device: Menu › System Info › Device Info). */
export async function addZkDevice(name: string, sn: string, branchId: string): Promise<R> {
  await requireUser(["executive"]);
  const n = name.trim().slice(0, 60);
  const serial = sn.trim();
  if (!n) return err("กรุณาตั้งชื่อเครื่อง เช่น เครื่องสแกนสาขาลาดพร้าว");
  if (!/^[A-Za-z0-9]{6,30}$/.test(serial)) return err("Serial Number ไม่ถูกต้อง (ตัวอักษร/ตัวเลข 6-30 ตัว ดูได้ที่เมนู ข้อมูลเครื่อง)");
  if (branchId && !(await (await collections()).branches.findOne({ _id: branchId }, { projection: { _id: 1 } }))) return err("ไม่พบสาขา");
  const doc = await getIntegrations();
  if ((doc.scanners?.length ?? 0) >= 20) return err("เพิ่มเครื่องได้สูงสุด 20 เครื่อง");
  if (doc.scanners?.some((d) => d.sn?.toLowerCase() === serial.toLowerCase())) return err("Serial Number นี้ลงทะเบียนแล้ว");
  const id = `sc${randomBytes(4).toString("hex")}`;
  await patch({ scanners: [...(doc.scanners ?? []), { id, name: n, sn: serial, ...(branchId ? { branchId } : {}), secretHash: "", createdAt: new Date().toISOString() }] });
  await audit("integration.save", `scanner:${id}`, `${n} · ZKTeco ${serial}`);
  return ok("เพิ่มเครื่อง ZKTeco แล้ว ตั้งค่า Cloud Server ที่เครื่องตามคู่มือด้านล่าง");
}

/** Renames a scanner and/or moves it to another branch. Scans already recorded keep the label they were stored with. */
export async function updateScanner(id: string, name: string, branchId: string): Promise<R> {
  await requireUser(["executive"]);
  const n = name.trim().slice(0, 60);
  if (!n) return err("กรุณาตั้งชื่อเครื่อง");
  if (branchId && !(await (await collections()).branches.findOne({ _id: branchId }, { projection: { _id: 1 } }))) return err("ไม่พบสาขา");
  const doc = await getIntegrations();
  const list = doc.scanners ?? [];
  if (!list.some((d) => d.id === id)) return err("ไม่พบเครื่อง");
  await patch({ scanners: list.map((d) => {
    if (d.id !== id) return d;
    const { branchId: _old, ...rest } = d;
    void _old;
    return { ...rest, name: n, ...(branchId ? { branchId } : {}) };
  }) });
  await audit("integration.save", `scanner:${id}`, `แก้ไขเครื่อง ${n}${branchId ? ` · สาขา ${branchId}` : ""}`);
  return ok("บันทึกการแก้ไขเครื่องแล้ว");
}

export async function removeScanner(id: string): Promise<R> {
  await requireUser(["executive"]);
  const doc = await getIntegrations();
  await patch({ scanners: (doc.scanners ?? []).filter((s) => s.id !== id) });
  await audit("integration.remove", `scanner:${id}`);
  return ok("ลบเครื่องแล้ว");
}

/** Apple Push (APNs) token auth: .p8 key from Apple Developer > Keys (enable Apple Push Notifications service). */
export async function saveApns(p8: string, keyId: string, teamId: string, bundleId: string, sandbox: boolean): Promise<R> {
  await requireUser(["executive"]);
  if (!p8.includes("PRIVATE KEY")) return err("ไฟล์ .p8 ไม่ถูกต้อง (ต้องมี -----BEGIN PRIVATE KEY-----)");
  if (!/^[A-Z0-9]{10}$/.test(keyId.trim()) || !/^[A-Z0-9]{10}$/.test(teamId.trim())) return err("Key ID และ Team ID ต้องเป็นตัวอักษร/ตัวเลข 10 หลัก");
  if (!/^[\w.-]{3,100}$/.test(bundleId.trim())) return err("Bundle ID ไม่ถูกต้อง");
  await patch({ apns: { keyId: keyId.trim(), teamId: teamId.trim(), bundleId: bundleId.trim(), sandbox, keyEnc: encryptSecret(p8.trim()), updatedAt: new Date().toISOString() } });
  await audit("integration.save", "apns", bundleId.trim());
  return ok("บันทึกการเชื่อมต่อ Apple Push แล้ว");
}

export async function removeApns(): Promise<R> {
  await requireUser(["executive"]);
  await patch({}, { apns: "" });
  await audit("integration.remove", "apns");
  return ok("ลบแล้ว");
}

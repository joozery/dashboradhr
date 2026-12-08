"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { getDocSettings } from "@/lib/doc-settings-db";
import { deleteFile, uploadFile, type StoredFile } from "@/lib/storage";

export type FormState = { error: string; saved: number };
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const textRaw = (f: FormData, k: string) => String(f.get(k) ?? "").replace(/\r\n/g, "\n").trim();

/** HR / executive: letterhead, signer + signature image, certificate wording and payslip labels. */
export async function saveDocumentSettings(prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): FormState => ({ error, saved: prev.saved });

  const companyName = text(formData, "companyName");
  const signerName = text(formData, "signerName");
  if (!companyName) return fail("กรุณาระบุชื่อบริษัท");
  if (!signerName) return fail("กรุณาระบุชื่อผู้ลงนาม");
  const limits: [string, number][] = [["companyName", 160], ["companyAddress", 400], ["taxId", 40], ["phone", 40], ["signerName", 120], ["signerTitle", 120], ["certWorkTitle", 120], ["certSalaryTitle", 120], ["certWorkBody", 4000], ["certSalaryBody", 4000], ["slipTitle", 120], ["slipFooter", 300], ["receiverLabel", 60], ["payerLabel", 60]];
  for (const [k, max] of limits) if (textRaw(formData, k).length > max) return fail(`ข้อความยาวเกินกำหนด (${max} ตัวอักษร)`);
  for (const k of ["certWorkTitle", "certSalaryTitle", "certWorkBody", "certSalaryBody", "slipTitle", "receiverLabel", "payerLabel"]) if (!textRaw(formData, k)) return fail("กรุณากรอกหัวข้อและเนื้อหาให้ครบ");

  const current = await getDocSettings();
  const pick = async (field: string, removeField: string, old: StoredFile | undefined): Promise<{ file: StoredFile | undefined; trash?: StoredFile }> => {
    const f = formData.get(field);
    if (f instanceof File && f.size > 0) {
      if (!f.type.startsWith("image/")) throw new Error("โลโก้และลายเซ็นต้องเป็นไฟล์รูป JPG, PNG หรือ WebP");
      return { file: await uploadFile("documents", f), trash: old };
    }
    if (formData.get(removeField) === "on") return { file: undefined, trash: old };
    return { file: old };
  };
  let logo, sig;
  try {
    logo = await pick("logoFile", "removeLogo", current.logo);
    sig = await pick("signatureFile", "removeSignature", current.signer.image);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "อัปโหลดไฟล์ไม่สำเร็จ");
  }

  const doc = {
    company: { name: companyName, address: text(formData, "companyAddress"), taxId: text(formData, "taxId"), phone: text(formData, "phone") },
    logo: logo.file ?? null,
    signer: { name: signerName, title: text(formData, "signerTitle"), image: sig.file ?? null },
    certificate: {
      work: { title: textRaw(formData, "certWorkTitle"), body: textRaw(formData, "certWorkBody") },
      salary: { title: textRaw(formData, "certSalaryTitle"), body: textRaw(formData, "certSalaryBody") },
    },
    slip: { title: textRaw(formData, "slipTitle"), footer: textRaw(formData, "slipFooter"), receiverLabel: textRaw(formData, "receiverLabel"), payerLabel: textRaw(formData, "payerLabel") },
    updatedAt: new Date().toISOString(),
    updatedBy: user.id,
  };
  const { settings } = await collections();
  await settings.updateOne({ _id: "documents" }, { $set: doc }, { upsert: true });
  for (const t of [logo.trash, sig.trash]) if (t) await deleteFile(t.key).catch(() => undefined);
  await audit("settings.documents", undefined, "หัวกระดาษ / ลายเซ็น / ข้อความเอกสาร");
  revalidatePath("/documents");
  return { error: "", saved: Date.now() };
}

"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { documentSettingsId } from "@/lib/doc-settings";
import { getDocSettings } from "@/lib/doc-settings-db";
import { deleteFile, uploadFile, type StoredFile } from "@/lib/storage";

export type FormState = { error: string; saved: number };
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const textRaw = (f: FormData, k: string) => String(f.get(k) ?? "").replace(/\r\n/g, "\n").trim();

async function deleteUnreferenced(files: (StoredFile | undefined)[]) {
  const { settings } = await collections();
  for (const file of files) {
    if (!file) continue;
    const used = await settings.countDocuments({ $or: [{ "logo.key": file.key }, { "signer.image.key": file.key }] });
    if (!used) await deleteFile(file.key).catch(() => undefined);
  }
}

/** HR / executive: letterhead, signer + signature image, certificate wording and payslip labels. */
export async function saveDocumentSettings(prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser(MANAGERS);
  const fail = (error: string): FormState => ({ error, saved: prev.saved });
  const branchId = text(formData, "branchId");
  const { branches, settings } = await collections();
  if (branchId && !(await branches.findOne({ _id: branchId }, { projection: { _id: 1 } }))) return fail("ไม่พบสาขาที่เลือก");

  const companyName = text(formData, "companyName");
  const signerName = text(formData, "signerName");
  if (!companyName) return fail("กรุณาระบุชื่อบริษัท");
  if (!signerName) return fail("กรุณาระบุชื่อผู้ลงนาม");
  const limits: [string, number][] = [["companyName", 160], ["companyAddress", 400], ["taxId", 40], ["phone", 40], ["signerName", 120], ["signerTitle", 120], ["certWorkTitle", 120], ["certSalaryTitle", 120], ["certWorkBody", 4000], ["certSalaryBody", 4000], ["slipTitle", 120], ["slipFooter", 300], ["receiverLabel", 60], ["payerLabel", 60]];
  for (const [k, max] of limits) if (textRaw(formData, k).length > max) return fail(`ข้อความยาวเกินกำหนด (${max} ตัวอักษร)`);
  for (const k of ["certWorkTitle", "certSalaryTitle", "certWorkBody", "certSalaryBody", "slipTitle", "receiverLabel", "payerLabel"]) if (!textRaw(formData, k)) return fail("กรุณากรอกหัวข้อและเนื้อหาให้ครบ");

  const current = await getDocSettings(branchId);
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
  await settings.updateOne({ _id: documentSettingsId(branchId) }, { $set: doc }, { upsert: true });
  await deleteUnreferenced([logo.trash, sig.trash]);
  await audit("settings.documents", branchId || undefined, `หัวกระดาษ / ลายเซ็น / ข้อความเอกสาร${branchId ? ` · สาขา ${branchId}` : " · แบบกลาง"}`);
  revalidatePath("/documents");
  return { error: "", saved: Date.now() };
}

/** Remove one branch override so its employees use the central template again. */
export async function resetBranchDocumentSettings(branchId: string): Promise<string> {
  await requireUser(MANAGERS);
  const { branches, settings } = await collections();
  if (!branchId || !(await branches.findOne({ _id: branchId }, { projection: { _id: 1 } }))) return "ไม่พบสาขาที่เลือก";
  const current = await getDocSettings(branchId);
  await settings.deleteOne({ _id: documentSettingsId(branchId) });
  await deleteUnreferenced([current.logo, current.signer.image]);
  await audit("settings.documents", branchId, "กลับไปใช้เทมเพลตกลาง");
  revalidatePath("/documents");
  return "";
}

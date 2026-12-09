import Link from "next/link";
import { DocumentSettingsForm } from "@/components/settings/DocumentSettingsForm";
import s from "@/components/settings/DocumentSettings.module.css";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { canManage } from "@/lib/config";
import { collections } from "@/lib/db";
import { documentSettingsId } from "@/lib/doc-settings";
import { getDocSettings } from "@/lib/doc-settings-db";

export const metadata = { title: "เอกสาร / หัวกระดาษ | HR Dashboard" };

export default async function DocumentsPage({ searchParams }: PageProps<"/documents">) {
  const me = await requireUser();
  const selected = (await searchParams).branch;
  const { branches, settings } = await collections();
  const branchRows = await branches.find({}, { projection: { _id: 1, name: 1 } }).sort({ name: 1 }).toArray();
  const branchId = typeof selected === "string" && branchRows.some((b) => b._id === selected) ? selected : "";
  const [docs, branchOverride] = await Promise.all([
    getDocSettings(branchId),
    branchId ? settings.findOne({ _id: documentSettingsId(branchId) }, { projection: { _id: 1 } }) : Promise.resolve(null),
  ]);
  const branchName = branchRows.find((b) => b._id === branchId)?.name;
  return (
    <>
      <PageHeader title="เอกสาร / หัวกระดาษ" description="กำหนดเทมเพลตกลางหรือแยกตามสาขา สำหรับหนังสือรับรองและสลิปที่พนักงานเปิดในแอป" />
      <div className={s.scopePicker}>
        <strong>เลือกเทมเพลต</strong>
        <nav className={s.scopes} aria-label="เทมเพลตเอกสารตามสาขา">
          <Link href="/documents" aria-current={!branchId ? "page" : undefined}>แบบกลาง · ทุกสาขา</Link>
          {branchRows.map((b) => <Link key={b._id} href={`/documents?branch=${encodeURIComponent(b._id)}`} aria-current={branchId === b._id ? "page" : undefined}>{b.name}</Link>)}
        </nav>
        <p>{branchId ? branchOverride ? `สาขา${branchName}ใช้เทมเพลตเฉพาะสาขา` : `สาขา${branchName}ยังใช้เทมเพลตกลาง กดบันทึกเพื่อสร้างแบบเฉพาะสาขา` : "สาขาที่ไม่มีเทมเพลตเฉพาะจะใช้แบบกลางนี้"}</p>
      </div>
      <DocumentSettingsForm key={`${branchId}:${JSON.stringify(docs)}`} docs={docs} branchId={branchId} hasOverride={Boolean(branchOverride)} canEdit={canManage(me.role)} assetVersion={String(docs.logo?.key.slice(-8) ?? "") + String(docs.signer.image?.key.slice(-8) ?? "")} />
    </>
  );
}

import { DocumentSettingsForm } from "@/components/settings/DocumentSettingsForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { canManage } from "@/lib/config";
import { getDocSettings } from "@/lib/doc-settings-db";

export const metadata = { title: "เอกสาร / หัวกระดาษ | HR Dashboard" };

export default async function DocumentsPage() {
  const me = await requireUser();
  const docs = await getDocSettings();
  return (
    <>
      <PageHeader title="เอกสาร / หัวกระดาษ" description="หัวกระดาษ ลายเซ็น และข้อความของหนังสือรับรองและสลิปเงินเดือนที่พนักงานเปิดในแอป" />
      <DocumentSettingsForm key={JSON.stringify(docs)} docs={docs} canEdit={canManage(me.role)} assetVersion={String(docs.logo?.key.slice(-8) ?? "") + String(docs.signer.image?.key.slice(-8) ?? "")} />
    </>
  );
}

import { ChangePasswordForm } from "@/components/settings/ChangePasswordForm";
import { BranchCards } from "@/components/settings/BranchCards";
import { BranchDialog } from "@/components/settings/BranchDialog";
import { IntegrationsPanel, type IntegrationsView } from "@/components/settings/IntegrationsPanel";
import { headers } from "next/headers";
import { aiUsageThisMonth } from "@/lib/ai";
import { AI_PROVIDERS, getIntegrations, type AiProvider } from "@/lib/integrations";
import { PermissionsForm } from "@/components/settings/PermissionsForm";
import { hrSeesSalary } from "@/lib/permissions";
import { DocumentSettingsForm } from "@/components/settings/DocumentSettingsForm";
import { getDocSettings } from "@/lib/doc-settings-db";
import { WorkSettingsForm } from "@/components/settings/WorkSettingsForm";
import { LeaveQuotaForm } from "@/components/settings/LeaveQuotaForm";
import { ProfileCard } from "@/components/settings/ProfileCard";
import { SettingsNav, type SettingsTab } from "@/components/settings/SettingsNav";
import { UserDialog } from "@/components/settings/UserDialog";
import { UserTable } from "@/components/settings/UserTable";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { requireUser } from "@/lib/auth";
import { canManage } from "@/lib/config";
import { collections } from "@/lib/db";
import { getLeaveQuota } from "@/lib/leave-quota";
import { getWorkSettings } from "@/lib/work-settings";
import s from "./settings.module.css";

export const metadata = { title: "ตั้งค่า | HR Dashboard" };
const TABS: SettingsTab[] = ["account", "users", "branches", "leave", "work", "documents", "integrations"];

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const me = await requireUser();
  const { tab: raw } = await searchParams;
  const tab = TABS.find((t) => t === raw && (t !== "integrations" || me.role === "executive")) ?? "account";
  const canEdit = canManage(me.role);

  const quota = tab === "leave" ? await getLeaveQuota() : undefined;
  const docs = tab === "documents" ? await getDocSettings() : undefined;
  const work = tab === "work" ? await getWorkSettings() : undefined;
  const salaryVisible = tab === "work" && me.role === "executive" ? await hrSeesSalary() : undefined;
  let integrations: IntegrationsView | undefined;
  if (tab === "integrations") {
    const [doc, used, h] = await Promise.all([getIntegrations(), aiUsageThisMonth(), headers()]);
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
    integrations = {
      providers: (Object.keys(AI_PROVIDERS) as AiProvider[]).map((id) => ({ id, label: AI_PROVIDERS[id].label, keyHint: AI_PROVIDERS[id].keyHint, defaultModel: AI_PROVIDERS[id].defaultModel, saved: doc.ai?.[id] && { mask: doc.ai[id]!.mask, model: doc.ai[id]!.model, updatedAt: doc.ai[id]!.updatedAt } })),
      active: doc.activeAi, limit: doc.aiMonthlyLimit ?? 100, used,
      fcm: doc.fcm && { projectId: doc.fcm.projectId, clientEmail: doc.fcm.clientEmail },
      apns: doc.apns && { keyId: doc.apns.keyId, teamId: doc.apns.teamId, bundleId: doc.apns.bundleId, sandbox: doc.apns.sandbox },
      scanners: (doc.scanners ?? []).map((d) => ({ id: d.id, name: d.name, lastSeen: d.lastSeen })),
      origin: `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`,
    };
  }
  const { users, branches, employees } = await collections();
  const [userList, branchList, staff] = await Promise.all([
    users.find({}, { projection: { passwordHash: 0 } }).sort({ role: 1, _id: 1 }).toArray(),
    branches.find().sort({ _id: 1 }).toArray(),
    employees.find({ active: true }, { projection: { branchId: 1 } }).toArray(),
  ]);

  return (
    <>
      <PageHeader title="ตั้งค่า" description="จัดการบัญชี ผู้ใช้ และสาขาของระบบ" />
      <div className={s.layout}>
        <SettingsNav active={tab} isExecutive={me.role === "executive"} counts={{ users: userList.length, branches: branchList.length }} />
        <div className={s.panel}>
          {tab === "account" && (
            <>
              <ProfileCard user={me} />
              <Card title="เปลี่ยนรหัสผ่าน" description="ใช้รหัสผ่านที่คาดเดายาก และไม่ซ้ำกับระบบอื่น">
                <ChangePasswordForm />
              </Card>
            </>
          )}
          {tab === "users" && (
            <section>
              <SectionHeader title="ผู้ใช้ dashboard" description="ผู้ที่เข้าระบบนี้ได้ HR และผู้บริหารจัดการได้เท่ากัน" action={canEdit ? <UserDialog /> : undefined} />
              <UserTable canEdit={canEdit} users={userList.map((u) => ({ id: u._id, name: u.name, role: u.role, isSelf: u._id === me.id }))} />
            </section>
          )}
          {tab === "branches" && (
            <section>
              <SectionHeader title="สาขา" description="ใช้ในรายชื่อพนักงานและคำนวณค่าคอมมิชชัน" action={canEdit ? <BranchDialog /> : undefined} />
              <BranchCards canEdit={canEdit} branches={branchList.map((b) => ({ id: b._id, name: b.name, commissionPercent: Math.round(b.commissionRate * 10000) / 100, staff: staff.filter((e) => e.branchId === b._id).length }))} />
            </section>
          )}
          {tab === "work" && work && (
            <Card title="เวลาทำงานและ OT" description="ใช้กับพนักงานทุกคนและทุกสาขา">
              <WorkSettingsForm work={work} canEdit={canEdit} />
            </Card>
          )}
          {tab === "work" && salaryVisible !== undefined && (
            <Card title="สิทธิ์การมองเห็นเงินเดือน" description="เฉพาะผู้บริหารตั้งค่าได้">
              <PermissionsForm hrSeesSalary={salaryVisible} />
            </Card>
          )}
          {tab === "documents" && docs && (
            <Card title="เอกสาร / หัวกระดาษ" description="หัวกระดาษ ลายเซ็น และข้อความของหนังสือรับรองและสลิปที่พนักงานเปิดในแอป">
              <DocumentSettingsForm key={JSON.stringify(docs)} docs={docs} canEdit={canEdit} />
            </Card>
          )}
          {tab === "integrations" && integrations && (
            <IntegrationsPanel view={integrations} />
          )}
          {tab === "leave" && quota && (
            <Card title="สิทธิ์วันลาต่อปี" description="ใช้กับพนักงานทุกคน นับตามปีปฏิทิน (ม.ค.-ธ.ค.)">
              <LeaveQuotaForm quota={quota} canEdit={canEdit} />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

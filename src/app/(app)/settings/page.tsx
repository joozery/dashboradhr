import { ChangePasswordForm } from "@/components/settings/ChangePasswordForm";
import { BranchCards } from "@/components/settings/BranchCards";
import { BranchDialog } from "@/components/settings/BranchDialog";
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
import s from "./settings.module.css";

export const metadata = { title: "ตั้งค่า | HR Dashboard" };
const TABS: SettingsTab[] = ["account", "users", "branches"];

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const me = await requireUser();
  const { tab: raw } = await searchParams;
  const tab = TABS.find((t) => t === raw) ?? "account";
  const canEdit = canManage(me.role);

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
        <SettingsNav active={tab} counts={{ users: userList.length, branches: branchList.length }} />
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
        </div>
      </div>
    </>
  );
}

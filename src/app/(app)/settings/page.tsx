import { ChangePasswordForm } from "@/components/settings/ChangePasswordForm";
import { canManage } from "@/lib/config";
import { BranchDialog } from "@/components/settings/BranchDialog";
import { BranchTable } from "@/components/settings/BranchTable";
import { UserDialog } from "@/components/settings/UserDialog";
import { UserTable } from "@/components/settings/UserTable";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { collections } from "@/lib/db";
import s from "./settings.module.css";

export default async function SettingsPage() {
  const me = await requireUser();
  const isHr = canManage(me.role);
  const { users, branches, employees } = await collections();
  const [userList, branchList, staff] = await Promise.all([users.find({}, { projection: { passwordHash: 0 } }).sort({ role: 1, _id: 1 }).toArray(), branches.find().sort({ _id: 1 }).toArray(), employees.find({ active: true }, { projection: { branchId: 1 } }).toArray()]);

  return (
    <>
      <PageHeader title="ตั้งค่า" description={isHr ? "บัญชีของคุณ ผู้ใช้ dashboard และสาขา" : "บัญชีของคุณ ผู้ใช้ dashboard และสาขา · โหมดดูอย่างเดียว"} />
      <div className={s.sections}>
        <Card title="เปลี่ยนรหัสผ่าน" description={`เข้าสู่ระบบเป็น ${me.name} (${me.id})`}>
          <ChangePasswordForm />
        </Card>

        <section>
          <div className={s.head}><div><h2 className={s.title}>ผู้ใช้ dashboard</h2><p className="muted">ผู้ที่เข้าระบบนี้ได้ (HR และผู้บริหารจัดการได้เท่ากัน)</p></div>{isHr && <UserDialog />}</div>
          <UserTable canEdit={isHr} users={userList.map((u) => ({ id: u._id, name: u.name, role: u.role, isSelf: u._id === me.id }))} />
        </section>

        <section>
          <div className={s.head}><div><h2 className={s.title}>สาขา</h2><p className="muted">ใช้ในรายชื่อพนักงานและคำนวณค่าคอมมิชชัน</p></div>{isHr && <BranchDialog />}</div>
          <BranchTable canEdit={isHr} branches={branchList.map((b) => ({ id: b._id, name: b.name, commissionPercent: Math.round(b.commissionRate * 10000) / 100, staff: staff.filter((e) => e.branchId === b._id).length }))} />
        </section>
      </div>
    </>
  );
}

import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/attendance/StatusBadge";
import { EditEmployeeDialog } from "@/components/employees/EditEmployeeDialog";
import { ResetPasswordDialog } from "@/components/employees/ResetPasswordDialog";
import { ToggleActiveButton } from "@/components/employees/ToggleActiveButton";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DescriptionList } from "@/components/ui/DescriptionList";
import { Table } from "@/components/ui/Table";
import { requireUser } from "@/lib/auth";
import { LEAVE_TYPES } from "@/lib/config";
import { collections } from "@/lib/db";
import { baht, DAY_NAMES, tenure } from "@/lib/format";
import { getEmployeeProfile, getLeaveUsage } from "@/lib/queries";
import { formatIdCard, maskAccount, maskIdCard } from "@/lib/thai-id";
import s from "./profile.module.css";

export default async function EmployeeProfilePage({ params }: PageProps<"/employees/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const profile = await getEmployeeProfile(id);
  if (!profile) notFound();
  const { employee: e, branch, history, hasPassword } = profile;
  const usage = await getLeaveUsage(e._id);
  const isHr = user.role === "hr";
  const branches = isHr ? (await (await collections()).branches.find().sort({ _id: 1 }).toArray()).map((b) => ({ id: b._id, name: b.name })) : [];

  // National ID and bank account are shown in full to HR only; everyone else gets them masked.
  const idCard = isHr ? formatIdCard(e.idCard) : maskIdCard(e.idCard);
  const bank = e.bankAccount ? (isHr ? `${e.bankName ?? ""} ${e.bankAccount}`.trim() : maskAccount(e.bankName, e.bankAccount)) : "–";

  return (
    <>
      <ButtonLink href="/employees" variant="ghost" size="sm" className={s.back}><ArrowLeft size={16} />พนักงานทั้งหมด</ButtonLink>
      <header className={s.head}>
        <Avatar name={e.firstName} size="lg" />
        <div>
          <h1 className={s.name}>{e.prefix}{e.firstName} {e.lastName}</h1>
          <p className="muted">{e.code} · {e.position} · {branch?.name}</p>
        </div>
        {e.active ? <Badge tone="success">ทำงานอยู่</Badge> : <Badge tone="neutral">ออกแล้ว</Badge>}
        {isHr && (
          <div className={s.action}>
            <EditEmployeeDialog branches={branches} values={{
              id: e._id, code: e.code, prefix: e.prefix, firstName: e.firstName, lastName: e.lastName, nickname: e.nickname, phone: e.phone, idCard: e.idCard ?? "",
              position: e.position, branchId: e.branchId, startDate: e.startDate, dayOff: e.dayOff, salary: e.salary, positionAllowance: e.positionAllowance,
              bankName: e.bankName ?? "", bankAccount: e.bankAccount ?? "",
            }} />
            <ResetPasswordDialog id={e._id} code={e.code} name={`${e.firstName} ${e.lastName}`} />
            <ToggleActiveButton id={e._id} active={e.active} />
          </div>
        )}
      </header>

      <div className={s.grid}>
        <Card title="ข้อมูลส่วนตัว">
          <DescriptionList items={[
            { label: "ชื่อ-นามสกุล", value: `${e.prefix}${e.firstName} ${e.lastName}` },
            { label: "ชื่อเล่น", value: e.nickname },
            { label: "เบอร์โทร", value: e.phone },
            { label: "เลขบัตรประชาชน", value: idCard },
          ]} />
        </Card>
        <Card title="ข้อมูลการทำงาน">
          <DescriptionList items={[
            { label: "รหัสพนักงาน", value: e.code },
            { label: "ตำแหน่ง", value: e.position },
            { label: "สาขา", value: branch?.name },
            { label: "วันเริ่มงาน", value: e.startDate },
            { label: "อายุงาน", value: tenure(e.startDate) },
            { label: "วันหยุดประจำสัปดาห์", value: `วัน${DAY_NAMES[e.dayOff]}` },
          ]} />
        </Card>
        <Card title="เงินเดือนและบัญชี">
          <DescriptionList items={[
            { label: "เงินเดือน", value: `฿${baht(e.salary)}` },
            { label: "ค่าตำแหน่ง", value: `฿${baht(e.positionAllowance)}` },
            { label: "รวมต่อเดือน", value: <strong>฿{baht(e.salary + e.positionAllowance)}</strong> },
            { label: "บัญชีรับเงินเดือน", value: bank },
          ]} />
        </Card>
        <Card title="บัญชีเข้าใช้แอปพนักงาน">
          <DescriptionList items={[
            { label: "ชื่อผู้ใช้", value: e.code },
            { label: "รหัสผ่าน", value: hasPassword ? <Badge tone="success">ตั้งแล้ว</Badge> : <Badge tone="warning">ยังไม่ได้ตั้ง</Badge> },
            ...(hasPassword && e.mustChangePassword ? [{ label: "สถานะ", value: <Badge tone="info">รอพนักงานเปลี่ยนรหัสครั้งแรก</Badge> }] : []),
          ]} />
        </Card>
        <Card title="การลาปีนี้" description="วันลาที่อนุมัติแล้ว">
          <DescriptionList items={Object.entries(LEAVE_TYPES).map(([k, label]) => ({ label, value: `${usage[k as keyof typeof usage]} วัน` }))} />
        </Card>
      </div>

      <h2 className={s.section}>การลงเวลา 14 วันล่าสุด</h2>
      <Table>
        <thead><tr><th>วันที่</th><th>เข้างาน</th><th>ออกงาน</th><th>สถานะ</th></tr></thead>
        <tbody>
          {history.map((h) => (
            <tr key={h.date}>
              <td><strong>{h.date}</strong></td>
              <td data-label="เข้างาน">{h.checkIn ?? "–"}</td>
              <td data-label="ออกงาน">{h.checkOut ?? "–"}</td>
              <td data-label="สถานะ"><StatusBadge status={h.status} /></td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

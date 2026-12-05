import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/attendance/StatusBadge";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DescriptionList } from "@/components/ui/DescriptionList";
import { Table } from "@/components/ui/Table";
import { ToggleActiveButton } from "@/components/employees/ToggleActiveButton";
import { requireUser } from "@/lib/auth";
import { LEAVE_TYPES } from "@/lib/config";
import { baht, DAY_NAMES, tenure } from "@/lib/format";
import { getEmployeeProfile, getLeaveUsage } from "@/lib/queries";
import s from "./profile.module.css";

export default async function EmployeeProfilePage({ params }: PageProps<"/employees/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const profile = await getEmployeeProfile(id);
  if (!profile) notFound();
  const { employee: e, branch, history } = profile;
  const usage = await getLeaveUsage(e._id);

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
        {user.role === "hr" && <div className={s.action}><ToggleActiveButton id={e._id} active={e.active} /></div>}
      </header>

      <div className={s.grid}>
        <Card title="ข้อมูลทั่วไป">
          <DescriptionList items={[
            { label: "ชื่อเล่น", value: e.nickname },
            { label: "เบอร์โทร", value: e.phone },
            { label: "ตำแหน่ง", value: e.position },
            { label: "สาขา", value: branch?.name },
            { label: "วันเริ่มงาน", value: e.startDate },
            { label: "อายุงาน", value: tenure(e.startDate) },
            { label: "วันหยุดประจำสัปดาห์", value: `วัน${DAY_NAMES[e.dayOff]}` },
          ]} />
        </Card>
        <Card title="ค่าตอบแทน" description={user.role === "hr" ? undefined : "ข้อมูลสำหรับผู้บริหาร"}>
          <DescriptionList items={[
            { label: "เงินเดือน", value: `฿${baht(e.salary)}` },
            { label: "เงินประจำตำแหน่ง", value: `฿${baht(e.positionAllowance)}` },
            { label: "รวมต่อเดือน", value: <strong>฿{baht(e.salary + e.positionAllowance)}</strong> },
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

import { ArrowLeft, Pencil } from "lucide-react";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/attendance/StatusBadge";
import { EmployeeDocuments } from "@/components/employees/EmployeeDocuments";
import { EmployeeRecords } from "@/components/employees/EmployeeRecords";
import { canSeeSalary, MASK } from "@/lib/permissions";
import { AiReportCard } from "@/components/ai/AiReportCard";
import { getActiveAi } from "@/lib/integrations";
import { PdpaCard } from "@/components/employees/PdpaCard";
import { PhotoUpload } from "@/components/employees/PhotoUpload";
import { ResetPasswordDialog } from "@/components/employees/ResetPasswordDialog";
import { ToggleActiveButton } from "@/components/employees/ToggleActiveButton";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { BankLabel } from "@/components/ui/BankLabel";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DescriptionList } from "@/components/ui/DescriptionList";
import { Table } from "@/components/ui/Table";
import { requireUser } from "@/lib/auth";
import { collections } from "@/lib/db";
import { LEAVE_TYPES, canManage } from "@/lib/config";
import { bangkokDate, baht, DAY_NAMES, tenure } from "@/lib/format";
import { leaveBalance, getLeaveQuota } from "@/lib/leave-quota";
import { getEmployeeProfile, getLeaveUsage } from "@/lib/queries";
import { formatIdCard } from "@/lib/thai-id";
import s from "./profile.module.css";

export default async function EmployeeProfilePage({ params }: PageProps<"/employees/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const profile = await getEmployeeProfile(id);
  if (!profile) notFound();
  const { employee: e, branch, history, hasPassword } = profile;
  const [usage, quota] = await Promise.all([getLeaveUsage(e._id), getLeaveQuota()]);
  const isHr = canManage(user.role);
  const showSalary = await canSeeSalary(user.role);
  const aiMonth = bangkokDate().slice(0, 7);
  const [aiCfg, aiSaved] = isHr ? await Promise.all([getActiveAi(), (await collections()).aiReports.findOne({ _id: `perf:${e._id}:${aiMonth}` })]) : [undefined, null];
  const records = isHr ? await (await collections()).employeeRecords.find({ employee: e._id }).sort({ date: -1, createdAt: -1 }).limit(50).toArray() : [];

  const idCard = formatIdCard(e.idCard);
  const bank = e.bankAccount ? <BankLabel name={e.bankName} account={e.bankAccount} /> : "–";

  return (
    <>
      <ButtonLink href="/employees" variant="ghost" size="sm" className={s.back}><ArrowLeft size={16} />พนักงานทั้งหมด</ButtonLink>
      <header className={s.head}>
        <Avatar name={e.firstName} size="lg" src={e.photo ? `/employees/${e._id}/file/photo?v=${e.photo.key.slice(-12)}` : undefined} />
        <div>
          <h1 className={s.name}>{e.prefix}{e.firstName} {e.lastName}</h1>
          <p className="muted">{e.code} · {e.position} · {branch?.name}</p>
        </div>
        {e.active ? <Badge tone="success">ทำงานอยู่</Badge> : <Badge tone="neutral">ออกแล้ว</Badge>}
        {isHr && (
          <div className={s.action}>
            <PhotoUpload employeeId={e._id} />
            <ButtonLink href={`/employees/${e._id}/edit`} variant="secondary"><Pencil size={16} />แก้ไขข้อมูล</ButtonLink>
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
        {isHr && (
          <Card title="ผู้ติดต่อฉุกเฉิน">
            <DescriptionList items={[{ label: "ชื่อ", value: e.emergencyName }, { label: "ความสัมพันธ์", value: e.emergencyRelation }, { label: "เบอร์โทร", value: e.emergencyPhone }]} />
          </Card>
        )}
        <Card title="ข้อมูลการทำงาน">
          <DescriptionList items={[
            { label: "รหัสพนักงาน", value: e.code },
            { label: "ตำแหน่ง", value: e.position },
            { label: "แผนก", value: e.department },
            { label: "กะทำงาน", value: e.shiftStart ? `${e.shiftStart}-${e.shiftEnd}` : "ตามค่าบริษัท" },
            { label: "สาขา", value: branch?.name },
            { label: "วันเริ่มงาน", value: e.startDate },
            { label: "อายุงาน", value: tenure(e.startDate) },
            { label: "วันหยุดประจำสัปดาห์", value: `วัน${DAY_NAMES[e.dayOff]}` },
          ]} />
        </Card>
        <Card title="เงินเดือนและบัญชี">
          <DescriptionList items={[
            { label: "เงินเดือน", value: showSalary ? `฿${baht(e.salary)}` : MASK },
            { label: "ค่าตำแหน่ง", value: showSalary ? `฿${baht(e.positionAllowance)}` : MASK },
            { label: "รวมต่อเดือน", value: <strong>{showSalary ? `฿${baht(e.salary + e.positionAllowance)}` : MASK}</strong> },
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
        <Card title="การลาปีนี้" description="วันลาที่อนุมัติแล้ว เทียบกับสิทธิ์ต่อปี">
          <DescriptionList items={Object.entries(LEAVE_TYPES).map(([k, label]) => {
            const b = leaveBalance(quota[k as keyof typeof quota], usage[k as keyof typeof usage]);
            return {
              label,
              value: (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                  {b.quota === 0 ? `${b.used} วัน (ไม่จำกัด)` : `${b.used} / ${b.quota} วัน · เหลือ ${b.remaining}`}
                  {b.out && <Badge tone="danger">หมดแล้ว</Badge>}
                  {b.low && <Badge tone="danger">ใกล้หมด</Badge>}
                </span>
              ),
            };
          })} />
        </Card>
      </div>

      {isHr && <div style={{ marginTop: 16 }}><AiReportCard title="วิเคราะห์ผลงานด้วย AI" description="สรุปจุดเด่น จุดที่ควรปรับปรุง และข้อมูลประกอบโบนัส จากการลงเวลา งาน รายงานประจำวัน และประวัติ" kind="perf" reportKey={e._id} month={aiMonth} text={aiSaved?.text} meta={aiSaved ? `${aiSaved.provider}/${aiSaved.model} · ${aiSaved.createdAt.slice(0, 16).replace("T", " ")}` : undefined} configured={Boolean(aiCfg)} /></div>}
      {isHr && <div style={{ marginTop: 16 }}><EmployeeRecords employeeId={e._id} today={bangkokDate()} records={records.map((r) => ({ id: r._id, kind: r.kind, date: r.date, text: r.text, score: r.score }))} /></div>}
      {user.role === "executive" && <div style={{ marginTop: 16 }}><PdpaCard id={e._id} code={e.code} active={e.active} consentAt={e.pdpaConsent?.at} /></div>}
      {isHr && <div style={{ marginTop: 16 }}><EmployeeDocuments employeeId={e._id} documents={e.documents ?? []} canEdit /></div>}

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

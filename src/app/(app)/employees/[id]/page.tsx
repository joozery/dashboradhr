import { ArrowLeft, Briefcase, Building2, CalendarDays, Clock3, IdCard, Pencil, Phone, Plane, Users, Wallet } from "lucide-react";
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
  const count = (st: string) => history.filter((h) => h.status === st).length;
  const present = count("on-time") + count("late");
  const leaveUsed = Object.values(usage).reduce((a, b) => a + b, 0);
  const STRIP: Record<string, { c: string; t: string }> = {
    "on-time": { c: "#16a34a", t: "ตรงเวลา" }, late: { c: "#f59e0b", t: "สาย" }, missing: { c: "#dc2626", t: "ไม่พบการลงเวลา" }, "day-off": { c: "#cbd0d8", t: "วันหยุด" }, leave: { c: "#3b82f6", t: "ลา" },
  };

  return (
    <>
      <ButtonLink href="/employees" variant="ghost" size="sm" className={s.back}><ArrowLeft size={16} />พนักงานทั้งหมด</ButtonLink>

      <section className={s.hero}>
        <div className={s.cover} aria-hidden />
        <div className={s.heroBody}>
          <div className={s.avatarRing}>
            <Avatar name={e.firstName} size="xl" src={e.photo ? `/employees/${e._id}/file/photo?v=${e.photo.key.slice(-12)}` : undefined} />
          </div>
          <div className={s.identity}>
            <div className={s.nameRow}>
              <h1 className={s.name}>{e.prefix}{e.firstName} {e.lastName}{e.nickname && <span className={s.nick}> ({e.nickname})</span>}</h1>
              {e.active ? <Badge tone="success">ทำงานอยู่</Badge> : <Badge tone="neutral">ออกแล้ว</Badge>}
            </div>
            <ul className={s.chips}>
              <li><IdCard size={14} />{e.code}</li>
              <li><Briefcase size={14} />{e.position}</li>
              {branch && <li><Building2 size={14} />{branch.name}</li>}
              {e.department && <li><Users size={14} />{e.department}</li>}
              {e.phone && <li><Phone size={14} />{e.phone}</li>}
            </ul>
          </div>
          {isHr && (
            <div className={s.action}>
              <PhotoUpload employeeId={e._id} />
              <ButtonLink href={`/employees/${e._id}/edit`} variant="secondary"><Pencil size={16} />แก้ไขข้อมูล</ButtonLink>
              <ResetPasswordDialog id={e._id} code={e.code} name={`${e.firstName} ${e.lastName}`} />
              <ToggleActiveButton id={e._id} active={e.active} />
            </div>
          )}
        </div>
        <dl className={s.stats}>
          <div className={s.stat}><dt><CalendarDays size={15} />อายุงาน</dt><dd>{tenure(e.startDate)}</dd><small>เริ่มงาน {e.startDate}</small></div>
          <div className={s.stat}><dt><Wallet size={15} />รายได้ต่อเดือน</dt><dd>{showSalary ? `฿${baht(e.salary + e.positionAllowance)}` : MASK}</dd><small>เงินเดือน + ค่าตำแหน่ง</small></div>
          <div className={s.stat}><dt><Clock3 size={15} />มาทำงาน 14 วันล่าสุด</dt><dd>{present} วัน</dd><small>สาย {count("late")} · ไม่พบการลงเวลา {count("missing")}</small></div>
          <div className={s.stat}><dt><Plane size={15} />ลาปีนี้</dt><dd>{leaveUsed} วัน</dd><small>นับเฉพาะที่อนุมัติแล้ว</small></div>
        </dl>
      </section>

      <div className={s.layout}>
        <div className={s.main}>
          <div className={s.pair}>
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
                { label: "แผนก", value: e.department },
                { label: "สาขา", value: branch?.name },
                { label: "กะทำงาน", value: e.shiftStart ? `${e.shiftStart}-${e.shiftEnd}` : "ตามค่าบริษัท" },
                { label: "วันหยุดประจำสัปดาห์", value: `วัน${DAY_NAMES[e.dayOff]}` },
              ]} />
            </Card>
          </div>

          <Card title="การลงเวลา 14 วันล่าสุด" description="เรียงจากวันเก่าไปใหม่ · เลื่อนเมาส์ที่ช่องเพื่อดูรายละเอียด">
            <div className={s.strip} role="img" aria-label="สถานะการลงเวลา 14 วันล่าสุด">
              {[...history].reverse().map((h) => (
                <span key={h.date} className={s.cell} style={{ background: STRIP[h.status].c }} title={`${h.date} · ${STRIP[h.status].t}`} />
              ))}
            </div>
            <ul className={s.legend}>
              {Object.values(STRIP).map((x) => <li key={x.t}><i style={{ background: x.c }} />{x.t}</li>)}
            </ul>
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
          </Card>

          {isHr && <AiReportCard title="วิเคราะห์ผลงานด้วย AI" description="สรุปจุดเด่น จุดที่ควรปรับปรุง และข้อมูลประกอบโบนัส จากการลงเวลา งาน รายงานประจำวัน และประวัติ" kind="perf" reportKey={e._id} month={aiMonth} text={aiSaved?.text} meta={aiSaved ? `${aiSaved.provider}/${aiSaved.model} · ${aiSaved.createdAt.slice(0, 16).replace("T", " ")}` : undefined} configured={Boolean(aiCfg)} />}
          {isHr && <EmployeeRecords employeeId={e._id} today={bangkokDate()} records={records.map((r) => ({ id: r._id, kind: r.kind, date: r.date, text: r.text, score: r.score }))} />}
          {isHr && <EmployeeDocuments employeeId={e._id} documents={e.documents ?? []} canEdit />}
        </div>

        <aside className={s.side}>
          <Card title="เงินเดือนและบัญชี">
            <DescriptionList items={[
              { label: "เงินเดือน", value: showSalary ? `฿${baht(e.salary)}` : MASK },
              { label: "ค่าตำแหน่ง", value: showSalary ? `฿${baht(e.positionAllowance)}` : MASK },
              { label: "เบี้ยขยัน", value: showSalary ? `฿${baht(e.diligenceAllowance ?? 0)}` : MASK },
              { label: "รวมต่อเดือน", value: <strong>{showSalary ? `฿${baht(e.salary + e.positionAllowance + (e.diligenceAllowance ?? 0))}` : MASK}</strong> },
              { label: "บัญชีรับเงินเดือน", value: bank },
            ]} />
          </Card>
          <Card title="การลาปีนี้" description="เทียบกับสิทธิ์ต่อปี">
            <ul className={s.leaves}>
              {Object.entries(LEAVE_TYPES).map(([k, label]) => {
                const b = leaveBalance(quota[k as keyof typeof quota], usage[k as keyof typeof usage]);
                const pct = b.quota === 0 ? 0 : Math.min(100, Math.round((b.used / b.quota) * 100));
                return (
                  <li key={k}>
                    <div className={s.leaveHead}>
                      <span>{label}</span>
                      <span className={s.leaveNum}>{b.quota === 0 ? `${b.used} วัน (ไม่จำกัด)` : `${b.used} / ${b.quota} วัน`}</span>
                    </div>
                    {b.quota > 0 && <div className={s.bar}><i style={{ width: `${pct}%`, background: b.out || b.low ? "var(--danger)" : "var(--ink)" }} /></div>}
                    {(b.out || b.low) && <div className={s.leaveWarn}>{b.out ? "สิทธิ์หมดแล้ว" : `ใกล้หมด · เหลือ ${b.remaining} วัน`}</div>}
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card title="บัญชีเข้าใช้แอปพนักงาน">
            <DescriptionList items={[
              { label: "ชื่อผู้ใช้", value: e.code },
              { label: "รหัสผ่าน", value: hasPassword ? <Badge tone="success">ตั้งแล้ว</Badge> : <Badge tone="warning">ยังไม่ได้ตั้ง</Badge> },
              ...(hasPassword && e.mustChangePassword ? [{ label: "สถานะ", value: <Badge tone="info">รอเปลี่ยนรหัสครั้งแรก</Badge> }] : []),
            ]} />
          </Card>
          {isHr && (
            <Card title="ผู้ติดต่อฉุกเฉิน">
              <DescriptionList items={[{ label: "ชื่อ", value: e.emergencyName }, { label: "ความสัมพันธ์", value: e.emergencyRelation }, { label: "เบอร์โทร", value: e.emergencyPhone }]} />
            </Card>
          )}
          {user.role === "executive" && <PdpaCard id={e._id} code={e.code} active={e.active} consentAt={e.pdpaConsent?.at} />}
        </aside>
      </div>
    </>
  );
}

import { requireUser } from "@/lib/auth";
import { SHIFT_START } from "@/lib/config";
import { collections } from "@/lib/db";
import { bangkokDate, bangkokTime, baht, weekday } from "@/lib/format";

export default async function OverviewPage() {
  await requireUser();
  const { employees, branches, punches } = await collections();
  const today = bangkokDate();
  const [staff, branchList, todays] = await Promise.all([
    employees.find({ active: true }).toArray(),
    branches.find().sort({ _id: 1 }).toArray(),
    punches.find({ date: today }).toArray(),
  ]);

  const dow = weekday(today);
  const working = staff.filter((e) => e.dayOff !== dow);
  const checkedIn = new Set(todays.map((p) => p.employee));
  const late = todays.filter((p) => bangkokTime(p.checkIn) > SHIFT_START).length;
  const missing = working.filter((e) => !checkedIn.has(e._id));
  const payroll = staff.reduce((sum, e) => sum + e.salary + e.positionAllowance, 0);

  return (
    <>
      <h1>ภาพรวม</h1>
      <p className="muted">ข้อมูล ณ วันที่ {today}</p>
      <div className="cards">
        <div className="card accent"><div className="num">{staff.length}</div><div className="label">พนักงานทั้งหมด</div></div>
        <div className="card"><div className="num">{todays.length}/{working.length}</div><div className="label">ลงเวลาเข้างานวันนี้ (ไม่นับวันหยุด)</div></div>
        <div className="card"><div className="num">{late}</div><div className="label">มาสาย (หลัง {SHIFT_START})</div></div>
        <div className="card"><div className="num">฿{baht(payroll)}</div><div className="label">ฐานเงินเดือนรวม/เดือน</div></div>
      </div>
      <div className="grid2">
        <section className="panel">
          <h2>ยังไม่ลงเวลาวันนี้</h2>
          {missing.length === 0 ? <p className="muted">ลงเวลาครบทุกคนแล้ว</p> : (
            <table><tbody>
              {missing.map((e) => (
                <tr key={e._id}><td>{e.prefix}{e.firstName} {e.lastName}</td><td className="muted">{branchList.find((b) => b._id === e.branchId)?.name}</td></tr>
              ))}
            </tbody></table>
          )}
        </section>
        <section className="panel">
          <h2>พนักงานแยกตามสาขา</h2>
          <table><tbody>
            {branchList.map((b) => (
              <tr key={b._id}><td>{b.name}</td><td>{staff.filter((e) => e.branchId === b._id).length} คน</td></tr>
            ))}
          </tbody></table>
        </section>
      </div>
    </>
  );
}

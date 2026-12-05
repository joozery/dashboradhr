import { requireUser } from "@/lib/auth";
import { SHIFT_START } from "@/lib/config";
import { collections } from "@/lib/db";
import { bangkokDate, bangkokTime, isDate, weekday } from "@/lib/format";

export default async function AttendancePage({ searchParams }: PageProps<"/attendance">) {
  await requireUser();
  const { date: raw } = await searchParams;
  const date = isDate(raw) ? raw : bangkokDate();
  const { employees, punches } = await collections();
  const [staff, rows] = await Promise.all([
    employees.find({ active: true }).sort({ code: 1 }).toArray(),
    punches.find({ date }).toArray(),
  ]);
  const byEmployee = new Map(rows.map((p) => [p.employee, p]));
  const dow = weekday(date);

  return (
    <>
      <h1>การลงเวลา</h1>
      <form className="toolbar" method="get">
        <label>วันที่<input type="date" name="date" defaultValue={date} /></label>
        <button>ดูข้อมูล</button>
      </form>
      <div className="tablewrap">
        <table>
          <thead><tr><th>รหัส</th><th>ชื่อ</th><th>เข้างาน</th><th>ออกงาน</th><th>สถานะ</th></tr></thead>
          <tbody>
            {staff.map((e) => {
              const p = byEmployee.get(e._id);
              const dayOff = e.dayOff === dow;
              const status = p
                ? bangkokTime(p.checkIn) > SHIFT_START ? <span className="badge late">สาย</span> : <span className="badge ok">ตรงเวลา</span>
                : dayOff ? <span className="badge off">วันหยุด</span> : <span className="badge bad">ไม่พบการลงเวลา</span>;
              return (
                <tr key={e._id}>
                  <td>{e.code}</td>
                  <td>{e.prefix}{e.firstName} {e.lastName}</td>
                  <td>{p ? bangkokTime(p.checkIn) : "–"}</td>
                  <td>{p?.checkOut ? bangkokTime(p.checkOut) : "–"}</td>
                  <td>{status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

import { requireUser } from "@/lib/auth";
import { collections } from "@/lib/db";
import { baht } from "@/lib/format";
import { AddEmployeeForm } from "./add-employee-form";
import { setActive } from "./actions";

export default async function EmployeesPage() {
  const user = await requireUser();
  const { employees, branches } = await collections();
  const [staff, branchList] = await Promise.all([employees.find().sort({ code: 1 }).toArray(), branches.find().sort({ _id: 1 }).toArray()]);
  const canEdit = user.role === "hr";

  return (
    <>
      <h1>พนักงาน</h1>
      <p className="muted">{staff.filter((e) => e.active).length} คนที่ยังทำงานอยู่{canEdit ? "" : " · ผู้บริหารดูได้อย่างเดียว"}</p>
      <div className="tablewrap" style={{ marginTop: 16 }}>
        <table>
          <thead><tr><th>รหัส</th><th>ชื่อ</th><th>ตำแหน่ง</th><th>สาขา</th><th>เงินเดือน</th><th>เริ่มงาน</th><th>สถานะ</th>{canEdit && <th></th>}</tr></thead>
          <tbody>
            {staff.map((e) => (
              <tr key={e._id} style={e.active ? undefined : { opacity: 0.5 }}>
                <td>{e.code}</td>
                <td>{e.prefix}{e.firstName} {e.lastName} <span className="muted">({e.nickname})</span></td>
                <td>{e.position}</td>
                <td>{branchList.find((b) => b._id === e.branchId)?.name}</td>
                <td>฿{baht(e.salary + e.positionAllowance)}</td>
                <td>{e.startDate}</td>
                <td>{e.active ? <span className="badge ok">ทำงานอยู่</span> : <span className="badge off">ออกแล้ว</span>}</td>
                {canEdit && (
                  <td>
                    <form action={setActive.bind(null, e._id, !e.active)}>
                      <button className="link">{e.active ? "ตั้งเป็นลาออก" : "กลับมาทำงาน"}</button>
                    </form>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canEdit && (
        <section className="panel" style={{ marginTop: 20 }}>
          <h2>เพิ่มพนักงานใหม่</h2>
          <AddEmployeeForm branches={branchList.map((b) => ({ id: b._id, name: b.name }))} />
        </section>
      )}
    </>
  );
}

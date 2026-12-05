import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import { baht } from "@/lib/format";
import type { BranchDoc, EmployeeDoc } from "@/lib/db";
import { setActive } from "@/app/(app)/employees/actions";

export function EmployeeTable({ employees, branches, canEdit }: { employees: EmployeeDoc[]; branches: BranchDoc[]; canEdit: boolean }) {
  if (employees.length === 0) return <EmptyState title="ไม่พบพนักงาน" description="ลองเปลี่ยนคำค้นหาหรือตัวกรอง" />;
  return (
    <Table>
      <thead>
        <tr><th>พนักงาน</th><th>ตำแหน่ง</th><th>สาขา</th><th>เริ่มงาน</th><th className="num">เงินเดือน</th><th>สถานะ</th>{canEdit && <th />}</tr>
      </thead>
      <tbody>
        {employees.map((e) => (
          <tr key={e._id} style={e.active ? undefined : { opacity: 0.6 }}>
            <td>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Avatar name={e.firstName} />
                <div>
                  <div style={{ fontWeight: 600 }}>{e.prefix}{e.firstName} {e.lastName}{e.nickname && <span className="muted" style={{ fontWeight: 400 }}> ({e.nickname})</span>}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{e.code}</div>
                </div>
              </div>
            </td>
            <td>{e.position}</td>
            <td>{branches.find((b) => b._id === e.branchId)?.name}</td>
            <td>{e.startDate}</td>
            <td className="num">฿{baht(e.salary + e.positionAllowance)}</td>
            <td>{e.active ? <Badge tone="success">ทำงานอยู่</Badge> : <Badge tone="neutral">ออกแล้ว</Badge>}</td>
            {canEdit && (
              <td>
                <form action={setActive.bind(null, e._id, !e.active)}>
                  <Button variant={e.active ? "ghost" : "secondary"} size="sm">{e.active ? "ตั้งเป็นลาออก" : "กลับมาทำงาน"}</Button>
                </form>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

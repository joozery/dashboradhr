import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import type { AttendanceRow } from "@/lib/queries";
import { StatusBadge } from "./StatusBadge";

export function AttendanceTable({ rows }: { rows: AttendanceRow[] }) {
  if (rows.length === 0) return <EmptyState title="ไม่มีข้อมูลพนักงาน" />;
  return (
    <Table>
      <thead><tr><th>พนักงาน</th><th>สาขา</th><th>เข้างาน</th><th>ออกงาน</th><th>สถานะ</th></tr></thead>
      <tbody>
        {rows.map(({ employee: e, branch, checkIn, checkOut, status }) => (
          <tr key={e._id}>
            <td>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Avatar name={e.firstName} />
                <div><div style={{ fontWeight: 600 }}>{e.prefix}{e.firstName} {e.lastName}</div><div className="muted" style={{ fontSize: 12 }}>{e.code}</div></div>
              </div>
            </td>
            <td data-label="สาขา">{branch?.name}</td>
            <td data-label="เข้างาน">{checkIn ?? "–"}</td>
            <td data-label="ออกงาน">{checkOut ?? "–"}</td>
            <td data-label="สถานะ"><StatusBadge status={status} /></td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

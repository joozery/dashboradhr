import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import type { BranchDoc, EmployeeDoc } from "@/lib/db";
import { baht, tenure } from "@/lib/format";
import s from "./EmployeeTable.module.css";

export function EmployeeTable({ employees, branches }: { employees: EmployeeDoc[]; branches: BranchDoc[] }) {
  if (employees.length === 0) return <EmptyState title="ไม่พบพนักงาน" description="ลองเปลี่ยนคำค้นหาหรือตัวกรอง" />;
  return (
    <Table>
      <thead>
        <tr><th>พนักงาน</th><th>ตำแหน่ง</th><th>สาขา</th><th>อายุงาน</th><th className="num">เงินเดือน</th><th>สถานะ</th><th /></tr>
      </thead>
      <tbody>
        {employees.map((e) => (
          <tr key={e._id} className={e.active ? undefined : s.inactive}>
            <td>
              <Link href={`/employees/${e._id}`} className={s.person}>
                <Avatar name={e.firstName} />
                <span>
                  <span className={s.name}>{e.prefix}{e.firstName} {e.lastName}{e.nickname && <span className={s.nick}> ({e.nickname})</span>}</span>
                  <span className={s.code}>{e.code}</span>
                </span>
              </Link>
            </td>
            <td>{e.position}</td>
            <td><span className={s.branch}>{branches.find((b) => b._id === e.branchId)?.name}</span></td>
            <td>
              {tenure(e.startDate)}
              <span className={s.code}>เริ่ม {e.startDate}</span>
            </td>
            <td className="num">฿{baht(e.salary + e.positionAllowance)}</td>
            <td>{e.active ? <Badge tone="success">ทำงานอยู่</Badge> : <Badge tone="neutral">ออกแล้ว</Badge>}</td>
            <td className={s.go}><Link href={`/employees/${e._id}`} aria-label={`ดูรายละเอียด ${e.firstName}`}><ChevronRight size={18} /></Link></td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

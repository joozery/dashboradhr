import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import { duration, photoSrc } from "@/lib/format";
import type { AttendanceRow } from "@/lib/queries";
import { StatusBadge } from "./StatusBadge";
import s from "./AttendanceTable.module.css";

export function AttendanceTable({ rows, isToday }: { rows: AttendanceRow[]; isToday: boolean }) {
  if (rows.length === 0) return <EmptyState title="ไม่พบรายการ" description="ลองเปลี่ยนตัวกรอง สาขา หรือวันที่" />;
  return (
    <Table>
      <thead>
        <tr><th>พนักงาน</th><th data-priority="low">สาขา</th><th>เข้างาน</th><th>ออกงาน</th><th data-priority="low">ชั่วโมงทำงาน</th><th>สถานะ</th></tr>
      </thead>
      <tbody>
        {rows.map(({ employee: e, branch, checkIn, checkOut, status, lateMinutes, workedMinutes, inVia, outVia }) => (
          <tr key={e._id}>
            <td>
              <div className={s.person}>
                <Avatar name={e.firstName} src={photoSrc(e)} />
                <div><div className={s.name}>{e.prefix}{e.firstName} {e.lastName}</div><div className={s.sub}>{e.code}{e.nickname ? ` · ${e.nickname}` : ""}</div></div>
              </div>
            </td>
            <td data-label="สาขา" data-priority="low"><span className={s.branch}>{branch?.name}</span></td>
            <td data-label="เข้างาน">
              {checkIn ? (
                <div className={s.time}>
                  <strong className={status === "late" ? s.late : undefined}>{checkIn}</strong>
                  {status === "late" && <span className={s.lateNote}>สาย {duration(lateMinutes)}</span>}
                  {inVia && <span className={s.sub}>{inVia}</span>}
                </div>
              ) : <span className={s.none}>–</span>}
            </td>
            <td data-label="ออกงาน">
              {checkOut ? <div className={s.time}><strong>{checkOut}</strong>{outVia && <span className={s.sub}>{outVia}</span>}</div>
                : checkIn && isToday ? <span className={s.working}><i />ยังอยู่ที่ทำงาน</span>
                : <span className={s.none}>–</span>}
            </td>
            <td data-label="ชั่วโมงทำงาน" data-priority="low">{workedMinutes !== null ? duration(workedMinutes) : <span className={s.none}>–</span>}</td>
            <td data-label="สถานะ"><StatusBadge status={status} /></td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

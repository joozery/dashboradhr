import { photoSrc } from "@/lib/format";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { AttendanceRow } from "@/lib/queries";
import s from "./MissingList.module.css";

export function MissingList({ rows }: { rows: AttendanceRow[] }) {
  return (
    <Card title="ยังไม่ลงเวลา" description="พนักงานที่ต้องทำงานวันนี้แต่ยังไม่มีบันทึกเข้างาน" action={rows.length > 0 ? <Badge tone="danger">{rows.length} คน</Badge> : undefined}>
      {rows.length === 0 ? (
        <EmptyState title="ลงเวลาครบแล้ว" description="ไม่มีพนักงานที่ค้างลงเวลา" />
      ) : (
        <ul className={`${s.list} ${s.scroll}`}>
          {rows.map(({ employee: e, branch }) => (
            <li key={e._id}>
              <Avatar name={e.firstName} size="sm" src={photoSrc(e)} />
              <span>{e.prefix}{e.firstName} {e.lastName}</span>
              <span className={s.branch}>{branch?.name}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

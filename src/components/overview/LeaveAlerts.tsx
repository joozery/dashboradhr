import { photoSrc } from "@/lib/format";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { LEAVE_TYPES } from "@/lib/config";
import type { LeaveAlert } from "@/lib/queries";
import s from "./MissingList.module.css";

export function LeaveAlerts({ alerts }: { alerts: LeaveAlert[] }) {
  return (
    <Card title="สิทธิ์วันลาใกล้หมด" description="พนักงานที่ใช้สิทธิ์ลาปีนี้ใกล้หมดหรือหมดแล้ว" action={alerts.length > 0 ? <Badge tone="danger">{alerts.length} รายการ</Badge> : undefined}>
      {alerts.length === 0 ? (
        <EmptyState title="ยังไม่มีสิทธิ์ที่ใกล้หมด" description="ทุกคนยังมีวันลาคงเหลือเพียงพอ" />
      ) : (
        <ul className={s.list}>
          {alerts.map((a) => (
            <li key={`${a.employee._id}|${a.type}`}>
              <Avatar name={a.employee.firstName} size="sm" src={photoSrc(a.employee)} />
              <span>{a.employee.prefix}{a.employee.firstName} {a.employee.lastName}</span>
              <span className={s.branch}>{LEAVE_TYPES[a.type]} · ใช้ {a.used}/{a.quota} วัน</span>
              <Badge tone="danger">{a.out ? "หมดแล้ว" : `เหลือ ${a.remaining} วัน`}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { RuleAlert } from "@/lib/queries";
import s from "./MissingList.module.css";

export function RuleAlerts({ alerts }: { alerts: RuleAlert[] }) {
  return (
    <Card title="การแจ้งเตือนอัตโนมัติ" description="ตามเกณฑ์ที่ตั้งไว้ในตั้งค่า › เวลาทำงาน" action={alerts.length > 0 ? <Badge tone="danger">{alerts.length} รายการ</Badge> : undefined}>
      {alerts.length === 0 ? (
        <EmptyState title="ไม่มีรายการที่ต้องติดตาม" description="ไม่มีใครเข้าเกณฑ์แจ้งเตือนในตอนนี้" />
      ) : (
        <ul className={s.list}>
          {alerts.map((a) => (
            <li key={a.id}>
              <Link href={a.href}>{a.title}</Link>
              <span className={s.branch}>{a.detail}</span>
              <Badge tone={a.tone}>{a.tone === "danger" ? "ควรติดตาม" : "เฝ้าระวัง"}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

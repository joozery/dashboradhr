import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { getOvertimeStats } from "@/lib/queries";
import s from "./MissingList.module.css";

export function OvertimeCard({ stats }: { stats: Awaited<ReturnType<typeof getOvertimeStats>> }) {
  return (
    <Card title="ภาพรวม OT เดือนนี้" description="เทียบ OT ที่อนุมัติกับชั่วโมงที่อยู่เกินเวลาออกกะจริง" action={stats.pending > 0 ? <Link href="/requests?status=pending"><Badge tone="warning">รออนุมัติ {stats.pending}</Badge></Link> : undefined}>
      <ul className={s.list}>
        <li><span>OT ที่อนุมัติแล้ว</span><span className={s.branch}>{stats.approvedCount} รายการ</span><strong>{stats.approvedHours} ชม.</strong></li>
        <li><span>อยู่เกินเวลาออกกะ (จากเวลาลงเวลาจริง)</span><span className={s.branch} /><strong>{stats.stayedHours} ชม.</strong></li>
        {stats.top.map((t) => <li key={t.name}><span>{t.name}</span><span className={s.branch}>อยู่เกินมากสุด</span><strong>{t.hours} ชม.</strong></li>)}
      </ul>
    </Card>
  );
}

import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import { LEAVE_TYPES } from "@/lib/config";
import { bangkokDate, photoSrc } from "@/lib/format";
import type { LeaveRow } from "@/lib/queries";
import { DecisionActions } from "@/components/ui/DecisionActions";
import { DecisionBadge } from "@/components/ui/DecisionBadge";
import { decideLeave } from "@/app/(app)/leave/actions";
import { AttachmentLink } from "./AttachmentLink";
import s from "./LeaveTable.module.css";

const period = (a: string, b: string) => (a === b ? a : `${a} → ${b}`);

export function LeaveTable({ rows, canDecide }: { rows: LeaveRow[]; canDecide: boolean }) {
  if (rows.length === 0) return <EmptyState title="ไม่พบใบลา" description="ลองเปลี่ยนตัวกรองหรือแท็บสถานะ" />;
  const today = bangkokDate();
  return (
    <Table>
      <thead>
        <tr><th>พนักงาน</th><th>ประเภท</th><th>ช่วงวันที่ลา</th><th className="num">วัน</th><th data-priority="low">เหตุผล</th><th>สถานะ</th>{canDecide && <th />}</tr>
      </thead>
      <tbody>
        {rows.map(({ leave: l, employee: e }) => (
          <tr key={l._id}>
            <td>
              <div className={s.person}>
                <Avatar name={e?.firstName ?? "?"} src={photoSrc(e)} />
                <div>
                  <div className={s.name}>{e ? `${e.prefix}${e.firstName} ${e.lastName}` : "ไม่พบพนักงาน"}</div>
                  <div className={s.sub}>{e?.code} · ยื่นเมื่อ {l.createdAt.slice(0, 10)}</div>
                </div>
              </div>
            </td>
            <td data-label="ประเภท"><Badge tone="info">{LEAVE_TYPES[l.type]}</Badge></td>
            <td data-label="ช่วงวันที่ลา">
              <div className={s.block}>
                <span className={s.range}>{period(l.startDate, l.endDate)}</span>
                {l.status === "approved" && l.startDate <= today && l.endDate >= today && <span className={s.now}>กำลังลา</span>}
              </div>
            </td>
            <td className="num" data-label="จำนวนวัน">{l.days}</td>
            <td data-label="เหตุผล" data-priority="low" className={s.reason}>
              <div className={s.block}>
                {l.reason || "–"}
                {l.attachment && <AttachmentLink src={`/leave/${l._id}/attachment`} name={l.attachment.name} type={l.attachment.type} />}
                {l.decisionNote && <span className={s.note}>หมายเหตุ: {l.decisionNote}</span>}
              </div>
            </td>
            <td data-label="สถานะ"><DecisionBadge status={l.status} /></td>
            {canDecide && (
              <td data-stack={l.status === "pending" ? undefined : "hide"}>
                {l.status === "pending" && <DecisionActions id={l._id} decide={decideLeave} rejectTitle="ไม่อนุมัติใบลา" />}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

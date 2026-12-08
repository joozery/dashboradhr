import { ProofUpload } from "./ProofUpload";
import { decideRequest } from "@/app/(app)/requests/actions";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { DecisionActions } from "@/components/ui/DecisionActions";
import { DecisionBadge } from "@/components/ui/DecisionBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import { CERT_KINDS, REQUEST_KINDS } from "@/lib/config";
import { baht, thaiDate, thaiMonth, photoSrc } from "@/lib/format";
import type { RequestRow } from "@/lib/queries";
import s from "@/components/leave/LeaveTable.module.css";

function Detail({ r }: { r: RequestRow["request"] }) {
  if (r.kind === "advance") return <><strong>฿{baht(r.amount ?? 0)}</strong>{r.note && <span className={s.note}>{r.note}</span>}</>;
  if (r.kind === "punch") return <><strong>{r.fixIn}{r.fixOut ? `–${r.fixOut}` : ""}</strong><span className={s.note}>{r.fixDate ? thaiDate(r.fixDate) : "–"}{r.note ? ` · ${r.note}` : ""}</span></>;
  if (r.kind === "ot") return <><strong>{r.otHours ?? 0} ชม.</strong><span className={s.note}>{r.otDate ? thaiDate(r.otDate) : "–"}{r.note ? ` · ${r.note}` : ""}</span></>;
  if (r.kind === "slip") return <>สลิป {r.month ? thaiMonth(r.month) : "–"}</>;
  return <>{r.certKind ? CERT_KINDS[r.certKind] : "หนังสือรับรอง"}{r.purpose && <span className={s.note}>{r.purpose}</span>}</>;
}

export function RequestTable({ rows, canDecide }: { rows: RequestRow[]; canDecide: boolean }) {
  if (rows.length === 0) return <EmptyState title="ไม่พบคำขอ" description="ลองเปลี่ยนตัวกรองหรือแท็บสถานะ" />;
  return (
    <Table>
      <thead>
        <tr><th>พนักงาน</th><th>ประเภท</th><th>รายละเอียด</th><th data-priority="low">ยื่นเมื่อ</th><th>สถานะ</th>{canDecide && <th />}</tr>
      </thead>
      <tbody>
        {rows.map(({ request: r, employee: e }) => (
          <tr key={r._id}>
            <td>
              <div className={s.person}>
                <Avatar name={e?.firstName ?? "?"} src={photoSrc(e)} />
                <div>
                  <div className={s.name}>{e ? `${e.prefix}${e.firstName} ${e.lastName}` : "ไม่พบพนักงาน"}</div>
                  <div className={s.sub}>{e?.code}</div>
                </div>
              </div>
            </td>
            <td data-label="ประเภท"><Badge tone={r.kind === "advance" ? "warning" : "info"}>{REQUEST_KINDS[r.kind]}</Badge></td>
            <td data-label="รายละเอียด"><div className={`${s.block} ${s.reason}`}><Detail r={r} /></div></td>
            <td data-label="ยื่นเมื่อ" data-priority="low">{r.createdAt.slice(0, 10)}</td>
            <td data-label="สถานะ">
              <div className={s.block}>
                <DecisionBadge status={r.status} />
                {r.decisionNote && <span className={s.note}>{r.decisionNote}</span>}
              </div>
            </td>
            {canDecide && (
              <td data-stack={r.status === "pending" || r.kind === "advance" ? undefined : "hide"}>
                {r.status === "approved" && r.kind === "advance" && (
                  <div className={s.block}><ProofUpload id={r._id} hasProof={Boolean(r.proof)} />{r.proof && <a href={`/requests/${r._id}/proof`} target="_blank" rel="noreferrer" className={s.note}>📎 ดูสลิปโอน</a>}</div>
                )}
                {r.status === "pending" && <DecisionActions id={r._id} decide={decideRequest} rejectTitle="ไม่อนุมัติคำขอ" />}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

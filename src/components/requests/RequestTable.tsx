import { Clock, FileText, ReceiptText, Wallet, Paperclip, type LucideIcon } from "lucide-react";
import { decideRequest } from "@/app/(app)/requests/actions";
import { Avatar } from "@/components/ui/Avatar";
import { DecisionActions } from "@/components/ui/DecisionActions";
import { DecisionBadge } from "@/components/ui/DecisionBadge";
import { Table } from "@/components/ui/Table";
import { EmptyState } from "@/components/ui/EmptyState";
import { CERT_KINDS, REQUEST_KINDS, type RequestKind } from "@/lib/config";
import { baht, photoSrc, thaiDate, thaiMonth } from "@/lib/format";
import type { RequestRow } from "@/lib/queries";
import { ProofViewer } from "./ProofViewer";
import s from "./Requests.module.css";

const KIND: Record<RequestKind, { icon: LucideIcon; color: string; bg: string }> = {
  advance: { icon: Wallet, color: "#a16207", bg: "#fef3c7" },
  slip: { icon: ReceiptText, color: "#1d4ed8", bg: "#dbeafe" },
  certificate: { icon: FileText, color: "#6d28d9", bg: "#ede9fe" },
  punch: { icon: Clock, color: "#0f766e", bg: "#ccfbf1" },
};

function Summary({ r }: { r: RequestRow["request"] }) {
  if (r.kind === "advance") return <><div className={s.amount}>฿{baht(r.amount ?? 0)}</div>{r.note && <div className={s.note}>{r.note}</div>}</>;
  if (r.kind === "punch") return <><div className={s.title}>{r.fixIn}{r.fixOut ? ` – ${r.fixOut}` : ""}</div><div className={s.note}>{r.fixDate ? thaiDate(r.fixDate) : "–"}{r.note ? ` · ${r.note}` : ""}</div></>;
  if (r.kind === "slip") return <div className={s.title}>สลิปเงินเดือน {r.month ? thaiMonth(r.month) : "–"}</div>;
  return <><div className={s.title}>{r.certKind ? CERT_KINDS[r.certKind] : "หนังสือรับรอง"}</div>{r.purpose && <div className={s.note}>{r.purpose}</div>}</>;
}

export function RequestTable({ rows, canDecide }: { rows: RequestRow[]; canDecide: boolean }) {
  if (rows.length === 0) return <EmptyState title="ไม่พบคำขอ" description="ลองเปลี่ยนตัวกรองหรือแท็บสถานะ" />;
  return (
    <Table>
      <thead>
        <tr><th>พนักงาน</th><th>ประเภท</th><th>รายละเอียด</th><th data-priority="low">ยื่นเมื่อ</th><th>สถานะ</th>{canDecide && <th />}</tr>
      </thead>
      <tbody>
        {rows.map(({ request: r, employee: e }) => {
          const k = KIND[r.kind];
          const Icon = k.icon;
          const who = e ? `${e.prefix}${e.firstName} ${e.lastName}` : "ไม่พบพนักงาน";
          const paid = r.kind === "advance" && r.status === "approved";
          return (
            <tr key={r._id}>
              <td>
                <div className={s.person}>
                  <Avatar name={e?.firstName ?? "?"} src={photoSrc(e)} />
                  <div><div className={s.name}>{who}</div><div className={s.sub}>{e?.code}</div></div>
                </div>
              </td>
              <td data-label="ประเภท"><span className={s.kindTag} style={{ color: k.color, background: k.bg }}><Icon size={14} />{REQUEST_KINDS[r.kind]}</span></td>
              <td data-label="รายละเอียด"><div className={s.detail}><Summary r={r} /></div></td>
              <td data-label="ยื่นเมื่อ" data-priority="low">{r.createdAt.slice(0, 10)}</td>
              <td data-label="สถานะ">
                <div className={s.state}>
                  <DecisionBadge status={r.status} />
                  {r.decisionNote && <span className={s.decision}>{r.decisionNote}</span>}
                  {paid && !r.proof && <span className={s.paid}><Paperclip size={12} />ยังไม่แนบสลิป</span>}
                </div>
              </td>
              {canDecide && (
                <td data-stack={r.status === "pending" || paid ? undefined : "hide"}>
                  <div className={s.actions}>
                    {paid && <ProofViewer id={r._id} proof={r.proof ? { name: r.proof.name, type: r.proof.type } : undefined} who={who} amount={baht(r.amount ?? 0)} />}
                    {r.status === "pending" && <DecisionActions id={r._id} decide={decideRequest} rejectTitle="ไม่อนุมัติคำขอ" />}
                  </div>
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

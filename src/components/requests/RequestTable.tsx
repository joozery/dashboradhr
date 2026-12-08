import { Clock, FileText, ReceiptText, Wallet, CircleCheck, CircleAlert, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { decideRequest } from "@/app/(app)/requests/actions";
import { Avatar } from "@/components/ui/Avatar";
import { DecisionActions } from "@/components/ui/DecisionActions";
import { DecisionBadge } from "@/components/ui/DecisionBadge";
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
    <div className={s.list}>
      {rows.map(({ request: r, employee: e }) => {
        const k = KIND[r.kind];
        const Icon = k.icon;
        const who = e ? `${e.prefix}${e.firstName} ${e.lastName}` : "ไม่พบพนักงาน";
        const paid = r.kind === "advance" && r.status === "approved";
        return (
          <article key={r._id} className={s.card} data-status={r.status} style={{ "--kind": k.color, "--kind-bg": k.bg } as CSSProperties}>
            <div className={s.person}>
              <Avatar name={e?.firstName ?? "?"} src={photoSrc(e)} />
              <div>
                <div className={s.name}>{who}</div>
                <div className={s.sub}>{e?.code}</div>
              </div>
            </div>
            <div className={s.main}>
              <span className={s.icon}><Icon size={20} /></span>
              <div>
                <div className={s.kind}>{REQUEST_KINDS[r.kind]}</div>
                <Summary r={r} />
                <div className={s.meta}><span>ยื่นเมื่อ {thaiDate(r.createdAt.slice(0, 10))}</span></div>
              </div>
            </div>
            <div className={s.side}>
              <div className={s.state}>
                <DecisionBadge status={r.status} />
                {r.decisionNote && <span className={s.decision}>{r.decisionNote}</span>}
                {paid && (r.proof
                  ? <span className={s.paid} data-ok="true"><CircleCheck size={14} />แนบสลิปโอนแล้ว</span>
                  : <span className={s.paid} data-ok="false"><CircleAlert size={14} />ยังไม่แนบสลิปโอน</span>)}
              </div>
              {canDecide && (
                <div className={s.actions}>
                  {paid && <ProofViewer id={r._id} proof={r.proof ? { name: r.proof.name, type: r.proof.type } : undefined} who={who} amount={baht(r.amount ?? 0)} />}
                  {r.status === "pending" && <DecisionActions id={r._id} decide={decideRequest} rejectTitle="ไม่อนุมัติคำขอ" />}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

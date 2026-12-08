import { AuditFilters } from "@/components/audit/AuditFilters";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table } from "@/components/ui/Table";
import { requireUser } from "@/lib/auth";
import type { AuditDoc } from "@/lib/audit";
import { AUDIT_ACTIONS, type AuditAction } from "@/lib/audit-labels";
import { mongo } from "@/lib/db";
import { TIME_ZONE } from "@/lib/config";
import { Pagination } from "@/components/ui/Pagination";
import { pageParam } from "@/lib/paging";

const AUDIT_PAGE = 50;
import s from "@/components/leave/LeaveTable.module.css";

export const metadata = { title: "ประวัติการใช้งาน | HR Dashboard" };

const when = (iso: string) => new Date(iso).toLocaleString("th-TH", { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const one = (v: string | string[] | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** Executives only: the audit trail itself must not be readable by the people it records. */
export default async function AuditPage({ searchParams }: PageProps<"/audit">) {
  await requireUser(["executive"]);
  const sp = await searchParams;
  const action = one(sp.action);
  const user = one(sp.user)?.toLowerCase().slice(0, 60);
  const filter: Record<string, unknown> = {};
  if (action && action in AUDIT_ACTIONS) filter.action = action as AuditAction;
  if (user) filter.userId = user;

  const db = await mongo();
  const page = pageParam(sp.page);
  const col = db.collection<AuditDoc>("auditLogs");
  const [rows, total] = await Promise.all([col.find(filter).sort({ at: -1, _id: -1 }).skip((page - 1) * AUDIT_PAGE).limit(AUDIT_PAGE).toArray(), col.countDocuments(filter)]);

  return (
    <>
      <PageHeader title="ประวัติการใช้งาน" description="บันทึกว่าใครทำอะไรเมื่อไร เรียงจากล่าสุด (เห็นได้เฉพาะผู้บริหาร)" />
      <AuditFilters values={{ action, user }} resultCount={total} />
      {rows.length === 0 ? (
        <EmptyState title="ไม่พบรายการ" description="ลองเปลี่ยนตัวกรอง" />
      ) : (
        <Table>
          <thead><tr><th>เวลา</th><th>ผู้ใช้</th><th>การกระทำ</th><th>รายการที่เกี่ยวข้อง</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r._id}>
                <td data-label="เวลา" style={{ whiteSpace: "nowrap" }}>{when(r.at)}</td>
                <td data-label="ผู้ใช้"><strong>{r.userName}</strong><span className={s.note}>{r.userId}</span></td>
                <td data-label="การกระทำ"><Badge tone={r.action === "login.fail" ? "danger" : r.action.startsWith("login") || r.action === "logout" ? "neutral" : r.action.endsWith("delete") ? "warning" : "info"}>{AUDIT_ACTIONS[r.action] ?? r.action}</Badge></td>
                <td data-label="รายละเอียด">{r.target ?? "–"}{r.detail && <span className={s.note}>{r.detail}</span>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination basePath="/audit" params={{ action, user }} page={page} total={total} size={AUDIT_PAGE} />
    </>
  );
}

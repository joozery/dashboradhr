import { photoSrc } from "@/lib/format";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, type Tone } from "@/components/ui/Badge";
import { DecisionActions } from "@/components/ui/DecisionActions";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import { TASK_PRIORITY, TASK_STATUS, type TaskPriority, type TaskStatus } from "@/lib/config";
import type { TaskRow } from "@/lib/queries";
import { reviewTask } from "@/app/(app)/tasks/actions";
import { AttachmentLink } from "@/components/leave/AttachmentLink";
import { DeleteTaskButton } from "./DeleteTaskButton";
import s from "./Tasks.module.css";

const STATUS_TONE: Record<TaskStatus, Tone> = { todo: "neutral", doing: "info", submitted: "warning", done: "success" };
const PRIORITY_TONE: Record<TaskPriority, Tone> = { low: "neutral", normal: "info", high: "warning", urgent: "danger" };

export function TaskTable({ rows, canEdit }: { rows: TaskRow[]; canEdit: boolean }) {
  if (rows.length === 0) return <EmptyState title="ยังไม่มีงาน" description="กด “มอบหมายงาน” เพื่อสร้างงานใหม่" />;
  return (
    <Table>
      <thead><tr><th>งาน</th><th>ผู้รับผิดชอบ</th><th>ความสำคัญ</th><th>กำหนดส่ง</th><th>สถานะ</th>{canEdit && <th />}</tr></thead>
      <tbody>
        {rows.map(({ task: t, employee: e, overdue }) => (
          <tr key={t._id}>
            <td>
              <span className={s.title}>{t.title}</span>
              {t.description && <span className={s.sub}>{t.description}</span>}
              {t.submitNote && <span className={s.sub}>รายงานจากพนักงาน: {t.submitNote}</span>}
              {t.submitFiles?.map((f, i) => <AttachmentLink key={f.key} className={s.sub} src={`/tasks/${t._id}/files/${i}`} name={f.name} type={f.type} />)}
              {t.reviewNote && <span className={s.sub}>หมายเหตุผู้ตรวจ: {t.reviewNote}</span>}
            </td>
            <td data-label="ผู้รับผิดชอบ">{e ? <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Avatar name={e.firstName} size="sm" src={photoSrc(e)} />{e.prefix}{e.firstName}</span> : "–"}</td>
            <td data-label="ความสำคัญ"><Badge tone={PRIORITY_TONE[t.priority]}>{TASK_PRIORITY[t.priority]}</Badge></td>
            <td data-label="กำหนดส่ง"><span className={overdue ? s.late : undefined}>{t.dueDate}{overdue && " · เกินกำหนด"}</span></td>
            <td data-label="สถานะ"><Badge tone={STATUS_TONE[t.status]}>{TASK_STATUS[t.status]}</Badge></td>
            {canEdit && (
              <td>
                {t.status === "submitted" ? <DecisionActions id={t._id} decide={reviewTask} rejectTitle="ส่งงานกลับให้แก้ไข" /> : <DeleteTaskButton id={t._id} title={t.title} />}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

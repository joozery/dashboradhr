import { CheckCheck, ClipboardList, Hourglass, TimerOff } from "lucide-react";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import { TaskTable } from "@/components/tasks/TaskTable";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatGrid } from "@/components/ui/StatGrid";
import { Table } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { canManage, TASK_STATUS, type TaskStatus } from "@/lib/config";
import { bangkokDate, thaiDate } from "@/lib/format";
import { getRecentReports, getTasks } from "@/lib/queries";
import { Pagination } from "@/components/ui/Pagination";
import { PAGE_SIZE, pageParam } from "@/lib/paging";
import s from "@/components/tasks/Tasks.module.css";

export const metadata = { title: "งาน | HR Dashboard" };
const isStatus = (v: unknown): v is TaskStatus => typeof v === "string" && v in TASK_STATUS;

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const user = await requireUser();
  const canEdit = canManage(user.role);
  const sp = await searchParams;
  const status = isStatus(sp.status) ? sp.status : undefined;
  const page = pageParam(sp.page);
  const [{ rows, counts, employees, total }, reports] = await Promise.all([getTasks({ status }, { page, size: PAGE_SIZE }), getRecentReports()]);
  const open = counts.todo + counts.doing;

  return (
    <>
      <PageHeader title="งานและรายงานประจำวัน" description="มอบหมายงาน ติดตามความคืบหน้า และตรวจงานที่พนักงานส่ง" actions={canEdit ? <TaskDialog today={bangkokDate()} employees={employees.map((e) => ({ id: e._id, label: `${e.code} · ${e.prefix}${e.firstName} ${e.lastName}` }))} /> : undefined} />
      <StatGrid>
        <StatCard icon={ClipboardList} tone="brand" label="งานที่ค้างอยู่" value={open} hint="รอเริ่ม + กำลังทำ" />
        <StatCard icon={Hourglass} tone="warning" label="รอตรวจ" value={counts.submitted} hint="พนักงานส่งแล้ว" />
        <StatCard icon={TimerOff} tone="danger" label="เกินกำหนด" value={counts.overdue} hint="ยังไม่เสร็จและเลยกำหนดส่ง" />
        <StatCard icon={CheckCheck} tone="success" label="เสร็จแล้ว" value={counts.done} hint="ทั้งหมด" />
      </StatGrid>
      <div style={{ height: 20 }} />
      <Tabs label="สถานะงาน" active={status ?? "all"} items={[{ key: "all", label: "ทั้งหมด", count: counts.all, href: "/tasks" }, ...(Object.entries(TASK_STATUS) as [TaskStatus, string][]).map(([k, label]) => ({ key: k, label, count: counts[k], href: `/tasks?status=${k}` }))]} />
      <TaskTable rows={rows} canEdit={canEdit} />
      <Pagination basePath="/tasks" params={{ status }} page={page} total={total} size={PAGE_SIZE} />

      <h2 className={s.section}>รายงานประจำวันล่าสุด</h2>
      {reports.length === 0 ? <p className="muted">ยังไม่มีรายงานจากพนักงาน</p> : (
        <Table>
          <thead><tr><th>วันที่</th><th>พนักงาน</th><th>รายงาน</th></tr></thead>
          <tbody>
            {reports.map(({ report: r, employee: e }) => (
              <tr key={r._id}>
                <td data-label="วันที่" style={{ whiteSpace: "nowrap" }}>{thaiDate(r.date)}</td>
                <td data-label="พนักงาน">{e ? `${e.prefix}${e.firstName} ${e.lastName}` : "–"}</td>
                <td data-label="รายงาน">{r.text}{r.attachment && <> <a href={`/tasks/report/${encodeURIComponent(r._id)}`} target="_blank" rel="noreferrer"><Badge tone="info">📎 {r.attachment.name}</Badge></a></>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}

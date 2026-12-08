import { Banknote, FileText, Hourglass, Wallet } from "lucide-react";
import { Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { RequestFilters } from "@/components/requests/RequestFilters";
import { RequestTable } from "@/components/requests/RequestTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatGrid } from "@/components/ui/StatGrid";
import { StatusTabs } from "@/components/ui/StatusTabs";
import { requireUser } from "@/lib/auth";
import { isRequestKind, type LeaveStatus, canManage } from "@/lib/config";
import { baht } from "@/lib/format";
import { getRequests, getRequestStats } from "@/lib/queries";
import { Pagination } from "@/components/ui/Pagination";
import { PAGE_SIZE, pageParam } from "@/lib/paging";

const one = (v: string | string[] | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const isStatus = (v: unknown): v is LeaveStatus => v === "pending" || v === "approved" || v === "rejected";

export default async function RequestsPage({ searchParams }: PageProps<"/requests">) {
  const user = await requireUser();
  const sp = await searchParams;
  const status = one(sp.status);
  const kind = one(sp.kind);
  const q = one(sp.q);
  const filter = { status: isStatus(status) ? status : undefined, kind: isRequestKind(kind) ? kind : undefined, q };

  const isHr = canManage(user.role);
  const page = pageParam(sp.page);
  const [{ rows, counts, total }, stats] = await Promise.all([getRequests(filter, { page, size: PAGE_SIZE }), getRequestStats()]);

  return (
    <>
      <PageHeader
        title="คำขอ"
        description={isHr ? "เบิกเงินล่วงหน้า สลิปย้อนหลัง และหนังสือรับรอง" : "คำขอของพนักงานทุกสาขา · โหมดดูอย่างเดียว"}
        actions={isHr ? <ButtonLink href="/requests/new" variant="primary"><Plus size={16} />บันทึกคำขอ</ButtonLink> : undefined}
      />
      <StatGrid>
        <StatCard icon={Hourglass} tone="warning" label="รออนุมัติ" value={stats.pending} hint="คำขอทุกประเภท" />
        <StatCard icon={Wallet} label="ยอดเบิกที่รออนุมัติ" value={`฿${baht(stats.pendingAdvanceTotal)}`} hint="เบิกเงินล่วงหน้า" />
        <StatCard icon={Banknote} tone="brand" label="เบิกเดือนนี้ (อนุมัติแล้ว)" value={`฿${baht(stats.approvedAdvanceThisMonth)}`} hint="หักในเงินเดือนงวดนี้" />
        <StatCard icon={FileText} label="เอกสารรออนุมัติ" value={stats.pendingDocs} hint="สลิปและหนังสือรับรอง" />
      </StatGrid>
      <StatusTabs basePath="/requests" active={filter.status ?? "all"} counts={counts} keep={{ q, kind: filter.kind }} />
      <RequestFilters values={{ q, kind: filter.kind, status: filter.status }} resultCount={total} />
      <RequestTable rows={rows} canDecide={isHr} />
      <Pagination basePath="/requests" params={{ q, kind: filter.kind, status: filter.status }} page={page} total={total} size={PAGE_SIZE} />
    </>
  );
}

import { Banknote, UserCheck, UserMinus, Users } from "lucide-react";
import { canManage } from "@/lib/config";
import { EmployeeFilters } from "@/components/employees/EmployeeFilters";
import { EmployeeTable } from "@/components/employees/EmployeeTable";
import { Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatGrid } from "@/components/ui/StatGrid";
import { requireUser } from "@/lib/auth";
import { baht } from "@/lib/format";
import { getEmployees } from "@/lib/queries";
import { canSeeSalary, MASK } from "@/lib/permissions";
import { Pagination } from "@/components/ui/Pagination";
import { PAGE_SIZE, pageParam } from "@/lib/paging";

const one = (v: string | string[] | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

export default async function EmployeesPage({ searchParams }: PageProps<"/employees">) {
  const user = await requireUser();
  const sp = await searchParams;
  const filter = { q: one(sp.q), branchId: one(sp.branchId), status: one(sp.status) };
  const page = pageParam(sp.page);
  const showSalary = await canSeeSalary(user.role);
  const { employees, branches, stats, total } = await getEmployees(filter, { page, size: PAGE_SIZE });
  const branchOptions = branches.map((b) => ({ id: b._id, name: b.name }));

  return (
    <>
      <PageHeader
        title="พนักงาน"
        description={canManage(user.role) ? "จัดการข้อมูลพนักงานทุกสาขา" : "ข้อมูลพนักงานทุกสาขา · โหมดดูอย่างเดียว"}
        actions={canManage(user.role) ? <ButtonLink href="/employees/new" variant="primary"><Plus size={16} />เพิ่มพนักงาน</ButtonLink> : undefined}
      />
      <StatGrid>
        <StatCard icon={Users} label="พนักงานทั้งหมด" value={stats.total} />
        <StatCard icon={UserCheck} tone="success" label="ทำงานอยู่" value={stats.active} />
        <StatCard icon={UserMinus} label="ออกแล้ว" value={stats.inactive} />
        <StatCard icon={Banknote} tone="brand" label="เงินเดือนเฉลี่ย" value={showSalary ? `฿${baht(stats.avgSalary)}` : MASK} hint="เฉพาะคนที่ทำงานอยู่" />
      </StatGrid>
      <EmployeeFilters branches={branchOptions} values={filter} resultCount={total} />
      <EmployeeTable employees={employees} branches={branches} showSalary={showSalary} />
      <Pagination basePath="/employees" params={{ q: filter.q, branchId: filter.branchId, status: filter.status }} page={page} total={total} size={PAGE_SIZE} />
    </>
  );
}

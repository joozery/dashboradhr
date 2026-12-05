import { Plus } from "lucide-react";
import { AddEmployeeForm } from "@/components/employees/AddEmployeeForm";
import { EmployeeFilters } from "@/components/employees/EmployeeFilters";
import { EmployeeTable } from "@/components/employees/EmployeeTable";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { getEmployees } from "@/lib/queries";
import s from "./employees.module.css";

const one = (v: string | string[] | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

export default async function EmployeesPage({ searchParams }: PageProps<"/employees">) {
  const user = await requireUser();
  const sp = await searchParams;
  const filter = { q: one(sp.q), branchId: one(sp.branchId), status: one(sp.status) };
  const { employees, branches, activeCount } = await getEmployees(filter);
  const canEdit = user.role === "hr";
  const branchOptions = branches.map((b) => ({ id: b._id, name: b.name }));

  return (
    <>
      <PageHeader title="พนักงาน" description={`ทำงานอยู่ ${activeCount} คน${canEdit ? "" : " · โหมดดูอย่างเดียว"}`} />
      <EmployeeFilters branches={branchOptions} values={filter} />
      <EmployeeTable employees={employees} branches={branches} canEdit={canEdit} />
      {canEdit && (
        <details className={s.add}>
          <summary className={s.summary}><Plus size={16} />เพิ่มพนักงานใหม่</summary>
          <Card className={s.addCard}><AddEmployeeForm branches={branchOptions} /></Card>
        </details>
      )}
    </>
  );
}

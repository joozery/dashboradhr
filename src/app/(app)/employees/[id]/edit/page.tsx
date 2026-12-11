import { notFound } from "next/navigation";
import { EmployeeForm } from "@/components/employees/EmployeeForm";
import { FormPage } from "@/components/ui/FormPage";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { canSeeSalary } from "@/lib/permissions";
import { getEmployeeProfile } from "@/lib/queries";

export const metadata = { title: "แก้ไขข้อมูลพนักงาน | HR Dashboard" };

export default async function EditEmployeePage({ params }: PageProps<"/employees/[id]/edit">) {
  const user = await requireUser(MANAGERS);
  const showSalary = await canSeeSalary(user.role);
  const { id } = await params;
  const profile = await getEmployeeProfile(id, 1);
  if (!profile) notFound();
  const e = profile.employee;
  const { branches } = await collections();
  const options = (await branches.find().sort({ _id: 1 }).toArray()).map((b) => ({ id: b._id, name: b.name }));
  return (
    <FormPage title={`แก้ไขข้อมูล ${e.firstName} ${e.lastName}`} description={`รหัสพนักงาน ${e.code} · ชื่อผู้ใช้และรหัสผ่านแก้ที่ปุ่ม "ตั้งรหัสผ่านใหม่" ในหน้าโปรไฟล์`} backHref={`/employees/${id}`} backLabel="กลับไปหน้าโปรไฟล์">
      <EmployeeForm
        branches={options}
        hidePay={!showSalary}
        successHref={`/employees/${id}`}
        cancelHref={`/employees/${id}`}
        values={{
          id: e._id, code: e.code, prefix: e.prefix, firstName: e.firstName, lastName: e.lastName, nickname: e.nickname, phone: e.phone, idCard: e.idCard ?? "",
          shiftStart: e.shiftStart ?? "", shiftEnd: e.shiftEnd ?? "", department: e.department ?? "", emergencyName: e.emergencyName ?? "", emergencyPhone: e.emergencyPhone ?? "", emergencyRelation: e.emergencyRelation ?? "",
          position: e.position, branchId: e.branchId, startDate: e.startDate, dayOff: e.dayOff, salary: showSalary ? e.salary : 0, positionAllowance: showSalary ? e.positionAllowance : 0, diligenceAllowance: showSalary ? (e.diligenceAllowance ?? 0) : 0,
          bankName: e.bankName ?? "", bankAccount: e.bankAccount ?? "",
        }}
      />
    </FormPage>
  );
}

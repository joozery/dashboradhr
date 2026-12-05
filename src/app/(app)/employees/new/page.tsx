import { EmployeeForm } from "@/components/employees/EmployeeForm";
import { FormPage } from "@/components/ui/FormPage";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";

export const metadata = { title: "เพิ่มพนักงาน | HR Dashboard" };

export default async function NewEmployeePage() {
  await requireUser(MANAGERS);
  const { branches } = await collections();
  const options = (await branches.find().sort({ _id: 1 }).toArray()).map((b) => ({ id: b._id, name: b.name }));
  return (
    <FormPage title="เพิ่มพนักงานใหม่" description="กรอกข้อมูลและตั้งบัญชีสำหรับเข้าใช้แอปพนักงาน" backHref="/employees" backLabel="พนักงานทั้งหมด">
      <EmployeeForm branches={options} successHref="/employees" cancelHref="/employees" />
    </FormPage>
  );
}

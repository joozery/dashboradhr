import { LeaveForm } from "@/components/leave/LeaveForm";
import { FormPage } from "@/components/ui/FormPage";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";

export const metadata = { title: "บันทึกใบลา | HR Dashboard" };

export default async function NewLeavePage() {
  await requireUser(MANAGERS);
  const { employees } = await collections();
  const staff = await employees.find({ active: true }, { projection: { _id: 1, code: 1, prefix: 1, firstName: 1, lastName: 1 } }).sort({ code: 1 }).toArray();
  return (
    <FormPage title="บันทึกใบลาแทนพนักงาน" description="จำนวนวันลาคำนวณให้อัตโนมัติ โดยไม่นับวันหยุดประจำสัปดาห์ของพนักงาน" backHref="/leave" backLabel="ใบลาทั้งหมด">
      <LeaveForm employees={staff.map((e) => ({ id: e._id, label: `${e.code} · ${e.prefix}${e.firstName} ${e.lastName}` }))} successHref="/leave" cancelHref="/leave" />
    </FormPage>
  );
}

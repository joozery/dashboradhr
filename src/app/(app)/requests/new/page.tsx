import { RequestForm } from "@/components/requests/RequestForm";
import { FormPage } from "@/components/ui/FormPage";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";

export const metadata = { title: "บันทึกคำขอ | HR Dashboard" };

export default async function NewRequestPage() {
  await requireUser(MANAGERS);
  const { employees } = await collections();
  const staff = await employees.find({ active: true }, { projection: { _id: 1, code: 1, prefix: 1, firstName: 1, lastName: 1 } }).sort({ code: 1 }).toArray();
  return (
    <FormPage title="บันทึกคำขอแทนพนักงาน" description="เบิกเงินล่วงหน้า สลิปย้อนหลัง หรือหนังสือรับรอง" backHref="/requests" backLabel="คำขอทั้งหมด">
      <RequestForm employees={staff.map((e) => ({ id: e._id, label: `${e.code} · ${e.prefix}${e.firstName} ${e.lastName}` }))} successHref="/requests" cancelHref="/requests" />
    </FormPage>
  );
}

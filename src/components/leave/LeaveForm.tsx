"use client";

import { createLeave, type CreateLeaveState } from "@/app/(app)/leave/actions";
import { DatePicker } from "@/components/ui/DatePicker";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { ACTIVE_LEAVE_TYPES } from "@/lib/config";
import { useServerForm } from "@/lib/use-server-form";
import s from "./LeaveForm.module.css";

const initial: CreateLeaveState = { error: "", saved: 0 };

export function LeaveForm({ employees, successHref, cancelHref }: { employees: { id: string; label: string }[]; successHref: string; cancelHref: string }) {
  const router = useRouter();
  const { state, pending, formProps } = useServerForm(createLeave, initial, () => router.push(successHref), undefined, (d) => ({ title: d.get("approveNow") ? "บันทึกและอนุมัติใบลาทันที?" : "บันทึกใบลาแทนพนักงาน?", description: d.get("approveNow") ? "วันลาจะถูกหักจากสิทธิ์ของพนักงานทันที" : "ใบลาจะเข้าสู่รายการรออนุมัติ" }));

  return (
    <form {...formProps} className={s.form}>
      <Field label="พนักงาน" className={s.full}>
        <Select name="employee" required defaultValue="">
          <option value="" disabled>เลือกพนักงาน</option>
          {employees.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
        </Select>
      </Field>
      <Field label="ประเภทการลา" className={s.full}>
        <Select name="type">{Object.entries(ACTIVE_LEAVE_TYPES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</Select>
      </Field>
      <Field label="ตั้งแต่วันที่"><DatePicker name="startDate" required /></Field>
      <Field label="ถึงวันที่"><DatePicker name="endDate" required /></Field>
      <Field label="เหตุผล" className={s.full}><Input name="reason" maxLength={300} placeholder="เช่น ไข้หวัด มีใบรับรองแพทย์" /></Field>
      <Field label="แนบใบรับรองแพทย์/เอกสาร (ไม่บังคับ · JPG, PNG, PDF ไม่เกิน 4 MB)" className={s.full}><Input type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf" /></Field>
      <label className={`${s.full} ${s.check}`}>
        <input type="checkbox" name="approveNow" defaultChecked /> อนุมัติทันที (บันทึกแทนพนักงาน)
      </label>
      <p className={`${s.full} muted`} style={{ fontSize: 13 }}>จำนวนวันลาคำนวณให้อัตโนมัติ โดยไม่นับวันหยุดประจำสัปดาห์ของพนักงาน</p>
      <div className={`${s.full} ${s.footer}`}>
        {state.error && <p className={s.error} role="alert">{state.error}</p>}
        <ButtonLink href={cancelHref} variant="ghost">ยกเลิก</ButtonLink>
        <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกใบลา"}</Button>
      </div>
    </form>
  );
}

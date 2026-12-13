"use client";

import { saveLeaveQuota, type FormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { ACTIVE_LEAVE_TYPES } from "@/lib/config";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";
import hf from "@/components/holidays/HolidayForm.module.css";

const initial: FormState = { error: "", saved: 0 };

export function LeaveQuotaForm({ quota, canEdit }: { quota: Record<string, number>; canEdit: boolean }) {
  const { state, pending, formProps } = useServerForm(saveLeaveQuota, initial, undefined, "บันทึกสิทธิ์วันลาแล้ว", { title: "บันทึกสิทธิ์วันลา?", description: "มีผลกับพนักงานทุกคน และใช้ตรวจสอบใบลาที่บันทึกหรืออนุมัติต่อจากนี้" });
  return (
    <form {...formProps} className={`${f.form} ${hf.form}`} style={{ maxWidth: 560 }}>
      {Object.entries(ACTIVE_LEAVE_TYPES).map(([key, label]) => (
        <Field key={key} label={`${label} (วัน/ปี)`}>
          <Input type="number" name={key} min={0} max={365} step={1} defaultValue={quota[key]} disabled={!canEdit} required />
        </Field>
      ))}
      <p className={`${f.full} muted`} style={{ fontSize: 13 }}>ใส่ 0 หมายถึงไม่จำกัดวัน ระบบจะไม่ให้บันทึกหรืออนุมัติใบลาที่เกินสิทธิ์ และแจ้งเตือนสีแดงเมื่อสิทธิ์ใกล้หมดหรือหมด</p>
      {canEdit && (
        <div className={`${f.full} ${f.footer}`}>
          {state.error && <p className={f.error} role="alert">{state.error}</p>}
          <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
        </div>
      )}
    </form>
  );
}

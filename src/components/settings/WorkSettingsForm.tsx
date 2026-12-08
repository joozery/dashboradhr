"use client";

import { saveWorkSettings, type FormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useServerForm } from "@/lib/use-server-form";
import type { WorkSettings } from "@/lib/work-settings";
import f from "@/components/leave/LeaveForm.module.css";
import hf from "@/components/holidays/HolidayForm.module.css";

const initial: FormState = { error: "", saved: 0 };

export function WorkSettingsForm({ work, canEdit }: { work: WorkSettings; canEdit: boolean }) {
  const { state, pending, formProps } = useServerForm(saveWorkSettings, initial, undefined, "บันทึกเวลาทำงานแล้ว");
  return (
    <form {...formProps} className={`${f.form} ${hf.form}`} style={{ maxWidth: 560 }}>
      <Field label="เวลาเข้างาน (เข้าหลังเวลานี้นับว่าสาย)"><Input type="time" name="shiftStart" defaultValue={work.shiftStart} disabled={!canEdit} required /></Field>
      <Field label="เวลาออกงาน"><Input type="time" name="shiftEnd" defaultValue={work.shiftEnd} disabled={!canEdit} required /></Field>
      <Field label="อัตราค่าล่วงเวลา OT (เท่าของค่าแรงรายชั่วโมง)" className={f.full}><Input type="number" name="otMultiplier" min={1} max={5} step={0.1} defaultValue={work.otMultiplier} disabled={!canEdit} required /></Field>
      <Field label="วงเงินเบิกล่วงหน้าต่อเดือน (% ของเงินเดือน)" className={f.full}><Input type="number" name="advanceLimitPct" min={0} max={100} step={1} defaultValue={work.advanceLimitPct} disabled={!canEdit} required /></Field>
      <Field label="แจ้งเตือนมาสายสะสม (ครั้ง/เดือน, 0 = ปิด)"><Input type="number" name="lateAlert" min={0} max={31} step={1} defaultValue={work.lateAlert} disabled={!canEdit} required /></Field>
      <Field label="แจ้งเตือนขาดงานสะสม (วัน/เดือน, 0 = ปิด)"><Input type="number" name="absentAlert" min={0} max={31} step={1} defaultValue={work.absentAlert} disabled={!canEdit} required /></Field>
      <Field label="แจ้งเตือนคำขอค้างเกิน (วัน, 0 = ปิด)" className={f.full}><Input type="number" name="staleDays" min={0} max={60} step={1} defaultValue={work.staleDays} disabled={!canEdit} required /></Field>
      <p className={`${f.full} muted`} style={{ fontSize: 13 }}>ค่าแรงรายชั่วโมง = เงินเดือน ÷ 30 วัน ÷ 8 ชั่วโมง คำนวณ OT จากคำขอที่อนุมัติแล้วเข้าสลิปเงินเดือนของเดือนนั้นอัตโนมัติ</p>
      {canEdit && (
        <div className={`${f.full} ${f.footer}`}>
          {state.error && <p className={f.error} role="alert">{state.error}</p>}
          <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
        </div>
      )}
    </form>
  );
}

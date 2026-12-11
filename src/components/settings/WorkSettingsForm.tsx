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
  const { state, pending, formProps } = useServerForm(saveWorkSettings, initial, undefined, "บันทึกเวลาทำงานแล้ว", { title: "บันทึกการตั้งค่าเวลาทำงาน?", description: "มีผลกับพนักงานทุกคนทันที (การนับมาสายและเกณฑ์แจ้งเตือน)" });
  return (
    <form {...formProps} className={`${f.form} ${hf.form}`} style={{ maxWidth: 560 }}>
      <Field label="เวลาเข้างาน (เข้าหลังเวลานี้นับว่าสาย)"><Input type="time" name="shiftStart" defaultValue={work.shiftStart} disabled={!canEdit} required /></Field>
      <Field label="เวลาออกงาน"><Input type="time" name="shiftEnd" defaultValue={work.shiftEnd} disabled={!canEdit} required /></Field>
      <Field label="วงเงินเบิกล่วงหน้าต่อเดือน (% ของเงินเดือน)" className={f.full}><Input type="number" name="advanceLimitPct" min={0} max={100} step={1} defaultValue={work.advanceLimitPct} disabled={!canEdit} required /></Field>
      <Field label="แจ้งเตือนมาสายสะสม (ครั้ง/เดือน, 0 = ปิด)"><Input type="number" name="lateAlert" min={0} max={31} step={1} defaultValue={work.lateAlert} disabled={!canEdit} required /></Field>
      <Field label="แจ้งเตือนขาดงานสะสม (วัน/เดือน, 0 = ปิด)"><Input type="number" name="absentAlert" min={0} max={31} step={1} defaultValue={work.absentAlert} disabled={!canEdit} required /></Field>
      <Field label="แจ้งเตือนคำขอค้างเกิน (วัน, 0 = ปิด)" className={f.full}><Input type="number" name="staleDays" min={0} max={60} step={1} defaultValue={work.staleDays} disabled={!canEdit} required /></Field>
      <Field label="ค่าปรับมาสาย (บาท/ครั้ง, 0 = ไม่ปรับ)" className={f.full}><Input type="number" name="latePenalty" min={0} max={100000} step="0.01" defaultValue={work.latePenalty} disabled={!canEdit} required /></Field>
      <Field label="ผ่อนผัน: สายไม่เกิน (นาที) ไม่นับ"><Input type="number" name="lateGraceMinutes" min={0} max={120} step={1} defaultValue={work.lateGraceMinutes} disabled={!canEdit} required /></Field>
      <Field label="ผ่อนผัน: ไม่ปรับ N ครั้งแรกต่อเดือน"><Input type="number" name="lateFreeCount" min={0} max={31} step={1} defaultValue={work.lateFreeCount} disabled={!canEdit} required /></Field>
      <p className={f.full} style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>ค่าปรับ = (จำนวนครั้งที่สายเกินนาทีผ่อนผัน − ครั้งที่ไม่ปรับ) × ค่าปรับต่อครั้ง ตัดเข้าสลิปเป็นรายการ "หักมาสาย" ปิดงวดแล้วยอดจะไม่เปลี่ยน</p>
      {canEdit && (
        <div className={`${f.full} ${f.footer}`}>
          {state.error && <p className={f.error} role="alert">{state.error}</p>}
          <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
        </div>
      )}
    </form>
  );
}

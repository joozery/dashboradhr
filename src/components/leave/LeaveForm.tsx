"use client";

import { useActionState, useEffect, useRef } from "react";
import { createLeave, type CreateLeaveState } from "@/app/(app)/leave/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { LEAVE_TYPES } from "@/lib/config";
import s from "./LeaveForm.module.css";

const initial: CreateLeaveState = { error: "", saved: 0 };

export function LeaveForm({ employees, onSaved }: { employees: { id: string; label: string }[]; onSaved?: () => void }) {
  const [state, action, pending] = useActionState(createLeave, initial);
  const notified = useRef(0);
  useEffect(() => {
    if (state.saved && state.saved !== notified.current) {
      notified.current = state.saved;
      onSaved?.();
    }
  }, [state.saved, onSaved]);

  return (
    <form action={action} className={s.form}>
      <Field label="พนักงาน" className={s.full}>
        <Select name="employee" required defaultValue="">
          <option value="" disabled>เลือกพนักงาน</option>
          {employees.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
        </Select>
      </Field>
      <Field label="ประเภทการลา" className={s.full}>
        <Select name="type">{Object.entries(LEAVE_TYPES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</Select>
      </Field>
      <Field label="ตั้งแต่วันที่"><Input type="date" name="startDate" required /></Field>
      <Field label="ถึงวันที่"><Input type="date" name="endDate" required /></Field>
      <Field label="เหตุผล" className={s.full}><Input name="reason" maxLength={300} placeholder="เช่น ไข้หวัด มีใบรับรองแพทย์" /></Field>
      <label className={`${s.full} ${s.check}`}>
        <input type="checkbox" name="approveNow" defaultChecked /> อนุมัติทันที (บันทึกแทนพนักงาน)
      </label>
      <p className={`${s.full} muted`} style={{ fontSize: 13 }}>จำนวนวันลาคำนวณให้อัตโนมัติ โดยไม่นับวันหยุดประจำสัปดาห์ของพนักงาน</p>
      <div className={`${s.full} ${s.footer}`}>
        {state.error && <p className={s.error} role="alert">{state.error}</p>}
        <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกใบลา"}</Button>
      </div>
    </form>
  );
}

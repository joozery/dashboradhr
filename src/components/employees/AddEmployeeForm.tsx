"use client";

import { useActionState, useEffect, useRef } from "react";
import { addEmployee, type AddEmployeeState } from "@/app/(app)/employees/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { DAY_NAMES } from "@/lib/format";
import s from "./AddEmployeeForm.module.css";

const initial: AddEmployeeState = { error: "", saved: 0 };

export function AddEmployeeForm({ branches, onSaved }: { branches: { id: string; name: string }[]; onSaved?: () => void }) {
  const [state, action, pending] = useActionState(addEmployee, initial);
  const notified = useRef(0);
  useEffect(() => {
    if (state.saved && state.saved !== notified.current) {
      notified.current = state.saved;
      onSaved?.();
    }
  }, [state.saved, onSaved]);

  return (
    <form action={action} className={s.form}>
      <Field label="รหัสพนักงาน"><Input name="code" placeholder="EMP007" required /></Field>
      <Field label="คำนำหน้า"><Select name="prefix"><option>นาย</option><option>นางสาว</option><option>นาง</option></Select></Field>
      <Field label="ชื่อ"><Input name="firstName" required /></Field>
      <Field label="นามสกุล"><Input name="lastName" required /></Field>
      <Field label="ชื่อเล่น"><Input name="nickname" /></Field>
      <Field label="เบอร์โทร"><Input name="phone" inputMode="tel" /></Field>
      <Field label="ตำแหน่ง"><Input name="position" defaultValue="พนักงานขาย" required /></Field>
      <Field label="สาขา"><Select name="branchId">{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></Field>
      <Field label="วันเริ่มงาน"><Input type="date" name="startDate" required /></Field>
      <Field label="เงินเดือน (บาท)"><Input type="number" name="salary" min={0} required /></Field>
      <Field label="วันหยุดประจำสัปดาห์"><Select name="dayOff">{DAY_NAMES.map((d, i) => <option key={d} value={i}>{d}</option>)}</Select></Field>
      <div className={s.footer}>
        {state.error && <p className={s.error} role="alert">{state.error}</p>}
        <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกพนักงาน"}</Button>
      </div>
    </form>
  );
}

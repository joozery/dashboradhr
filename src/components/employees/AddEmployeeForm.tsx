"use client";

import { useActionState } from "react";
import { addEmployee } from "@/app/(app)/employees/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import s from "./AddEmployeeForm.module.css";

const DAYS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];

export function AddEmployeeForm({ branches }: { branches: { id: string; name: string }[] }) {
  const [error, action, pending] = useActionState(addEmployee, "");
  return (
    <form action={action} className={s.form}>
      <Field label="รหัสพนักงาน"><Input name="code" placeholder="EMP007" required /></Field>
      <Field label="คำนำหน้า"><Select name="prefix"><option>นาย</option><option>นางสาว</option><option>นาง</option></Select></Field>
      <Field label="ชื่อ"><Input name="firstName" required /></Field>
      <Field label="นามสกุล"><Input name="lastName" required /></Field>
      <Field label="ชื่อเล่น"><Input name="nickname" /></Field>
      <Field label="ตำแหน่ง"><Input name="position" defaultValue="พนักงานขาย" required /></Field>
      <Field label="สาขา"><Select name="branchId">{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></Field>
      <Field label="วันเริ่มงาน"><Input type="date" name="startDate" required /></Field>
      <Field label="เงินเดือน (บาท)"><Input type="number" name="salary" min={0} required /></Field>
      <Field label="เบอร์โทร"><Input name="phone" /></Field>
      <Field label="วันหยุดประจำสัปดาห์"><Select name="dayOff">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</Select></Field>
      <div className={s.footer}>
        <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "เพิ่มพนักงาน"}</Button>
        {error && <p className={s.error} role="alert">{error}</p>}
      </div>
    </form>
  );
}

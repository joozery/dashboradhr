"use client";

import { changeOwnPassword, type FormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useServerForm } from "@/lib/use-server-form";
import s from "./Settings.module.css";

const initial: FormState = { error: "", saved: 0 };

export function ChangePasswordForm() {
  const { state, pending, formProps } = useServerForm(changeOwnPassword, initial);
  return (
    <form {...formProps} className={s.stack}>
      <Field label="รหัสผ่านปัจจุบัน"><Input type="password" name="current" autoComplete="current-password" required /></Field>
      <Field label="รหัสผ่านใหม่ (8 ตัวอักษรขึ้นไป)"><Input type="password" name="next" autoComplete="new-password" minLength={8} maxLength={100} required /></Field>
      <Field label="ยืนยันรหัสผ่านใหม่"><Input type="password" name="confirm" autoComplete="new-password" minLength={8} maxLength={100} required /></Field>
      <div className={s.row}>
        <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "เปลี่ยนรหัสผ่าน"}</Button>
        {state.error && <p className={s.error} role="alert">{state.error}</p>}
        {!state.error && state.saved > 0 && <p className={s.success} role="status">เปลี่ยนรหัสผ่านแล้ว อุปกรณ์อื่นที่ล็อกอินอยู่จะถูกออกจากระบบ</p>}
      </div>
    </form>
  );
}

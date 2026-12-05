"use client";

import { Dices, KeyRound } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { resetEmployeePassword } from "@/app/(app)/employees/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { randomPassword } from "@/lib/random-password";
import s from "./EmployeeForm.module.css";

export function ResetPasswordDialog({ id, code, name }: { id: string; code: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [pending, start] = useTransition();
  const ref = useRef<HTMLInputElement>(null);

  return (
    <>
      <Button variant="secondary" onClick={() => { setError(""); setDone(""); setOpen(true); }}><KeyRound size={16} />ตั้งรหัสผ่านใหม่</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`ตั้งรหัสผ่านใหม่ · ${name}`}>
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          const password = ref.current?.value ?? "";
          start(async () => {
            const result = await resetEmployeePassword(id, password);
            setError(result);
            if (!result) setDone(password);
          });
        }}>
          {done ? (
            <p role="status">ตั้งรหัสผ่านแล้ว แจ้งพนักงานได้เลย<br />ชื่อผู้ใช้ <strong>{code}</strong> · รหัสผ่าน <strong>{done}</strong><br /><span className="muted">ปิดหน้าต่างนี้แล้วจะดูรหัสนี้อีกไม่ได้</span></p>
          ) : (
            <>
              <Field label="รหัสผ่านใหม่ (8 ตัวอักษรขึ้นไป)">
                <div className={s.pw}>
                  <Input ref={ref} autoComplete="off" minLength={8} maxLength={100} required />
                  <Button type="button" variant="secondary" onClick={() => { if (ref.current) ref.current.value = randomPassword(); }}><Dices size={16} />สุ่ม</Button>
                </div>
              </Field>
              <p className="muted" style={{ fontSize: 13 }}>พนักงานจะถูกบังคับให้เปลี่ยนรหัสผ่านเมื่อเข้าใช้ครั้งต่อไป</p>
              <div className={s.footer}>
                {error && <p className={s.error} role="alert">{error}</p>}
                <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกรหัสผ่านใหม่"}</Button>
              </div>
            </>
          )}
        </form>
      </Modal>
    </>
  );
}

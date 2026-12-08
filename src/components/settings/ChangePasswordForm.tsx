"use client";

import { Check, Circle } from "lucide-react";
import { useEffect, useState } from "react";
import { changeOwnPassword, type FormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { cx } from "@/lib/cx";
import { useServerForm } from "@/lib/use-server-form";
import s from "./ChangePasswordForm.module.css";

const initial: FormState = { error: "", saved: 0 };

export function ChangePasswordForm() {
  const { state, pending, formProps } = useServerForm(changeOwnPassword, initial, undefined, "เปลี่ยนรหัสผ่านแล้ว", { title: "เปลี่ยนรหัสผ่าน?", description: "อุปกรณ์อื่นที่ล็อกอินบัญชีนี้อยู่จะถูกออกจากระบบ" });
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  useEffect(() => { if (state.saved) { setNext(""); setConfirm(""); } }, [state.saved]);

  const rules = [
    { ok: next.length >= 8, label: "ยาวอย่างน้อย 8 ตัวอักษร" },
    { ok: /[A-Za-z]/.test(next) && /[0-9]/.test(next), label: "มีทั้งตัวอักษรและตัวเลข (แนะนำ)" },
    { ok: next.length > 0 && next === confirm, label: "รหัสผ่านใหม่ทั้งสองช่องตรงกัน" },
  ];

  return (
    <form {...formProps} className={s.layout}>
      <div className={s.fields}>
        <Field label="รหัสผ่านปัจจุบัน"><Input type="password" name="current" autoComplete="current-password" required /></Field>
        <Field label="รหัสผ่านใหม่"><Input type="password" name="next" autoComplete="new-password" minLength={8} maxLength={100} required value={next} onChange={(e) => setNext(e.target.value)} /></Field>
        <Field label="ยืนยันรหัสผ่านใหม่"><Input type="password" name="confirm" autoComplete="new-password" minLength={8} maxLength={100} required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        <div className={s.actions}>
          <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "เปลี่ยนรหัสผ่าน"}</Button>
          {state.error && <p className={s.error} role="alert">{state.error}</p>}
        </div>
      </div>
      <aside className={s.tips} aria-label="เงื่อนไขรหัสผ่าน">
        <h4>เงื่อนไขรหัสผ่าน</h4>
        <ul>{rules.map((r) => <li key={r.label} className={cx(r.ok && s.ok)}>{r.ok ? <Check size={16} /> : <Circle size={16} />}{r.label}</li>)}</ul>
        <p>เมื่อเปลี่ยนรหัสผ่าน อุปกรณ์อื่นที่ล็อกอินบัญชีนี้อยู่จะถูกออกจากระบบทันที</p>
      </aside>
    </form>
  );
}

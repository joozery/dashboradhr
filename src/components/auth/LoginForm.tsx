"use client";

import { useActionState, useTransition, type FormEvent } from "react";
import { login } from "@/app/login/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import s from "./LoginForm.module.css";

export function LoginForm() {
  const [error, dispatch] = useActionState(login, "");
  const [pending, start] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // a plain form action would clear the username after a failed attempt
    const data = new FormData(e.currentTarget);
    start(() => dispatch(data));
  };
  return (
    <form onSubmit={onSubmit} className={s.form}>
      <div>
        <h1 className={s.title}>เข้าสู่ระบบ</h1>
        <p className="muted">สำหรับฝ่ายบุคคลและผู้บริหาร</p>
      </div>
      <Field label="ชื่อผู้ใช้"><Input name="username" autoComplete="username" autoCapitalize="none" required /></Field>
      <Field label="รหัสผ่าน"><Input name="password" type="password" autoComplete="current-password" required /></Field>
      {error && <p className={s.error} role="alert">{error}</p>}
      <Button disabled={pending} style={{ padding: 12 }}>{pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}</Button>
    </form>
  );
}

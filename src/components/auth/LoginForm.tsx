"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { login } from "@/app/login/actions";
import s from "./LoginForm.module.css";

const UserIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>
);
const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);
const EyeIcon = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 4l16 16" />}
  </svg>
);

export function LoginForm() {
  const [error, dispatch] = useActionState(login, "");
  const [pending, start] = useTransition();
  const [show, setShow] = useState(false);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // a plain form action would clear the username after a failed attempt
    const data = new FormData(e.currentTarget);
    start(() => dispatch(data));
  };
  return (
    <form onSubmit={onSubmit} className={s.card}>
      <header className={s.head}>
        <h1 className={s.title}>ยินดีต้อนรับกลับ</h1>
        <p className={s.sub}>เข้าสู่ระบบสำหรับฝ่ายบุคคลและผู้บริหาร</p>
      </header>

      <label className={s.field}>
        <span className={s.label}>ชื่อผู้ใช้</span>
        <span className={s.box}>
          <span className={s.icon}><UserIcon /></span>
          <input name="username" placeholder="กรอกชื่อผู้ใช้" autoComplete="username" autoCapitalize="none" required />
        </span>
      </label>

      <label className={s.field}>
        <span className={s.label}>รหัสผ่าน</span>
        <span className={s.box}>
          <span className={s.icon}><LockIcon /></span>
          <input name="password" type={show ? "text" : "password"} placeholder="กรอกรหัสผ่าน" autoComplete="current-password" required />
          <button type="button" className={s.eye} onClick={() => setShow((v) => !v)} aria-label={show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}><EyeIcon off={show} /></button>
        </span>
      </label>

      {error && <p className={s.error} role="alert">{error}</p>}
      <button className={s.submit} disabled={pending}>{pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}</button>
    </form>
  );
}

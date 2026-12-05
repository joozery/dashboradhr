"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, "");
  return (
    <form action={action}>
      <div>
        <div className="brand" style={{ padding: 0, fontSize: 22 }}>TYRE <span style={{ background: "#ffdb00", padding: "0 6px", borderRadius: 4 }}>SPACE</span></div>
        <p className="muted" style={{ margin: "4px 0 0" }}>HR Dashboard · สำหรับฝ่ายบุคคลและผู้บริหาร</p>
      </div>
      <label>ชื่อผู้ใช้<input name="username" autoComplete="username" autoCapitalize="none" required /></label>
      <label>รหัสผ่าน<input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={pending}>{pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}</button>
    </form>
  );
}

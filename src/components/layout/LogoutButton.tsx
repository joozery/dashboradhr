"use client";

import { LogOut } from "lucide-react";
import { useTransition } from "react";
import { logout } from "@/app/login/actions";
import { useConfirm } from "@/components/feedback/FeedbackProvider";
import s from "./Header.module.css";

/** Asks first: a mis-tap on the corner icon shouldn't throw away an unsaved form. */
export function LogoutButton() {
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  return (
    <button type="button" className={s.logout} aria-label="ออกจากระบบ" title="ออกจากระบบ" disabled={pending}
      onClick={async () => { if (await confirm({ title: "ออกจากระบบ?", description: "ข้อมูลที่กรอกค้างไว้และยังไม่บันทึกจะหายไป", confirmLabel: "ออกจากระบบ" })) start(() => logout()); }}>
      <LogOut size={18} />
    </button>
  );
}

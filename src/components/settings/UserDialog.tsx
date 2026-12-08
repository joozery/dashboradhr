"use client";

import { Plus } from "lucide-react";
import { useCallback, useState } from "react";
import { createUser, updateUser, type FormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { ROLE_LABEL, type Role } from "@/lib/config";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";

const initial: FormState = { error: "", saved: 0 };
export type UserRow = { id: string; name: string; role: Role; isSelf: boolean };

/** `user` set = edit mode (also sets a new password if filled); omitted = create. */
export function UserDialog({ user }: { user?: UserRow }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { state, pending, formProps } = useServerForm(user ? updateUser : createUser, initial, close, undefined, (d) => ({ title: user ? `บันทึกการแก้ไขผู้ใช้ "${user.id}"?` : `เพิ่มผู้ใช้ "${String(d.get("username") ?? "").trim()}"?`, description: user && String(d.get("password") ?? "") ? "รหัสผ่านใหม่จะมีผลทันที และผู้ใช้นี้จะถูกออกจากระบบในอุปกรณ์อื่น" : user ? undefined : "ผู้ใช้นี้จะเข้าสู่ระบบ dashboard ได้ทันที" }));

  return (
    <>
      {user ? <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>แก้ไข</Button> : <Button onClick={() => setOpen(true)}><Plus size={16} />เพิ่มผู้ใช้</Button>}
      <Modal open={open} onClose={() => setOpen(false)} title={user ? `แก้ไขผู้ใช้ · ${user.id}` : "เพิ่มผู้ใช้ dashboard"}>
        <form {...formProps} className={f.form}>
          {user ? <input type="hidden" name="id" value={user.id} /> : <Field label="ชื่อผู้ใช้" className={f.full}><Input name="username" autoCapitalize="none" autoComplete="off" required placeholder="เช่น somchai" /></Field>}
          <Field label="ชื่อที่แสดง"><Input name="name" defaultValue={user?.name} maxLength={60} required /></Field>
          <Field label="บทบาท">
            <Select name="role" defaultValue={user?.role ?? "executive"} disabled={user?.isSelf}>
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </Select>
          </Field>
          <Field label={user ? "ตั้งรหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)" : "รหัสผ่านเริ่มต้น (8 ตัวอักษรขึ้นไป)"} className={f.full}>
            <Input type="password" name="password" autoComplete="new-password" minLength={8} maxLength={100} required={!user} />
          </Field>
          {user && <p className={`${f.full} muted`} style={{ fontSize: 13 }}>ถ้าตั้งรหัสผ่านใหม่ ผู้ใช้คนนี้จะถูกออกจากระบบทุกอุปกรณ์</p>}
          <div className={`${f.full} ${f.footer}`}>
            {state.error && <p className={f.error} role="alert">{state.error}</p>}
            <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

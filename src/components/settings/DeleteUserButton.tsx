"use client";

import { useTransition } from "react";
import { deleteUser } from "@/app/(app)/settings/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";

export function DeleteUserButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const confirm = useConfirm();
  const onClick = async () => {
    if (!(await confirm({ title: `ลบผู้ใช้ "${name}"?`, description: `ชื่อผู้ใช้ ${id} จะเข้าสู่ระบบไม่ได้อีก`, confirmLabel: "ลบผู้ใช้", tone: "danger" }))) return;
    start(async () => { toast.fromResult(await deleteUser(id), "ลบผู้ใช้แล้ว"); });
  };
  return (
    <>
      <Button variant="danger" size="sm" disabled={pending} onClick={onClick}>ลบ</Button>
    </>
  );
}

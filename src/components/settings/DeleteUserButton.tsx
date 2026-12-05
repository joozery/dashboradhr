"use client";

import { useState, useTransition } from "react";
import { deleteUser } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/Button";

export function DeleteUserButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <>
      <Button variant="danger" size="sm" disabled={pending} onClick={() => { if (confirm(`ลบผู้ใช้ "${name}" (${id})? ผู้ใช้นี้จะเข้าสู่ระบบไม่ได้อีก`)) start(async () => setError(await deleteUser(id))); }}>ลบ</Button>
      {error && <span role="alert" style={{ color: "var(--danger)", fontSize: 13 }}>{error}</span>}
    </>
  );
}

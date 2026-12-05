"use client";

import { Download, Lock, LockOpen } from "lucide-react";
import { useState, useTransition } from "react";
import { closeMonth, reopenMonth } from "@/app/(app)/payroll/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import s from "./CloseMonthBar.module.css";

export function CloseMonthBar({ month, closed, canEdit }: { month: string; closed: boolean; canEdit: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const run = (fn: (m: string) => Promise<string>, confirmText: string) => {
    if (!confirm(confirmText)) return;
    start(async () => setError(await fn(month)));
  };
  return (
    <div className={s.bar}>
      {error && <span className={s.error} role="alert">{error}</span>}
      <ButtonLink href={`/payroll/export?month=${month}`} variant="secondary" external download><Download size={16} />ดาวน์โหลด CSV</ButtonLink>
      {canEdit && (closed
        ? <Button variant="ghost" disabled={pending} onClick={() => run(reopenMonth, "เปิดงวดนี้เพื่อแก้ไขอีกครั้ง? สลิปที่ปิดไว้จะถูกคำนวณใหม่จากข้อมูลล่าสุด")}><LockOpen size={16} />เปิดงวดอีกครั้ง</Button>
        : <Button disabled={pending} onClick={() => run(closeMonth, "ปิดงวดเงินเดือนนี้? ตัวเลขทั้งหมดจะถูกบันทึกเป็นสลิปที่แก้ไขไม่ได้ (เปิดงวดอีกครั้งได้ภายหลัง)")}><Lock size={16} />{pending ? "กำลังปิดงวด…" : "ปิดงวด"}</Button>)}
    </div>
  );
}

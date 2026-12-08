"use client";

import { Download, Lock, LockOpen } from "lucide-react";
import { useTransition } from "react";
import { closeMonth, reopenMonth } from "@/app/(app)/payroll/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import s from "./CloseMonthBar.module.css";

export function CloseMonthBar({ month, closed, canEdit }: { month: string; closed: boolean; canEdit: boolean }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const confirm = useConfirm();
  const run = async (fn: (m: string) => Promise<string>, ask: { title: string; description: string; confirmLabel: string }, done: string) => {
    if (!(await confirm(ask))) return;
    start(async () => { toast.fromResult(await fn(month), done); });
  };
  return (
    <div className={s.bar}>
      <ButtonLink href={`/payroll/export?month=${month}`} variant="secondary" external download><Download size={16} />ดาวน์โหลด CSV</ButtonLink>
      <ButtonLink href={`/payroll/export?month=${month}&format=xlsx`} variant="secondary" external download><Download size={16} />ดาวน์โหลด Excel</ButtonLink>
      {canEdit && (closed
        ? <Button variant="ghost" disabled={pending} onClick={() => run(reopenMonth, { title: "เปิดงวดนี้อีกครั้ง?", description: "สลิปที่ปิดไว้จะถูกคำนวณใหม่จากข้อมูลล่าสุด", confirmLabel: "เปิดงวด" }, "เปิดงวดอีกครั้งแล้ว")}><LockOpen size={16} />เปิดงวดอีกครั้ง</Button>
        : <Button disabled={pending} onClick={() => run(closeMonth, { title: "ปิดงวดเงินเดือนนี้?", description: "ตัวเลขทั้งหมดจะถูกบันทึกเป็นสลิปที่แก้ไขไม่ได้ (เปิดงวดอีกครั้งได้ภายหลัง)", confirmLabel: "ปิดงวด" }, "ปิดงวดเงินเดือนแล้ว")}><Lock size={16} />{pending ? "กำลังปิดงวด…" : "ปิดงวด"}</Button>)}
    </div>
  );
}
